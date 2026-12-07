import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { shapeFixture } from "./shape-fixture";

const captureDir = process.env.GR_CAPTURE_DIR;
const demoPdf = process.env.GR_CAPTURE_PDF;

async function capture(page: Page, file: string) {
  if (!captureDir) return;
  await mkdir(captureDir, { recursive: true });
  await page.screenshot({ path: resolve(captureDir, file), fullPage: true });
}

async function answer(page: Page, question: string, choice: string) {
  await page.getByRole("group", { name: question, exact: true }).getByRole("radio", { name: choice, exact: true }).click();
}

async function eligible(page: Page) {
  await answer(page, "Are you 18 or older?", "Yes");
  await answer(page, "Could anyone in the photo be under 18?", "No");
  await answer(page, "Is this an intimate image?", "No");
  await page.getByRole("checkbox", { name: /I have the agreement/ }).check();
}

test("a synthetic JPEG stays on-device through the result and both PDF choices", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Check a photo" })).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  const fixture = await shapeFixture(page);
  const expectedHash = createHash("sha256").update(fixture.buffer).digest("hex");
  const requests: string[] = [];
  context.on("request", (request) => {
    if (/^https?:/i.test(request.url())) requests.push(`${request.method()} ${request.url()}`);
  });

  await eligible(page);
  await page.locator("input[type=file]").setInputFiles(fixture);
  await capture(page, "01-photo-selection.png");
  await page.getByRole("button", { name: "Analyse on this device" }).click();
  await expect(page.getByRole("heading", { name: "Inconclusive" })).toBeVisible();
  await expect(page.getByText("Prototype, not calibrated")).toBeVisible();
  await expect(page.getByText(/GIMP \(synthetic fixture\)/)).toBeVisible();
  await expect(page.getByText(/may have been saved again/)).toBeVisible();
  await expect(page.locator("code")).toHaveText(expectedHash);
  const map = page.locator("canvas.heatmap");
  await expect(map).toBeVisible();
  const overlay = await map.evaluate((element: HTMLCanvasElement) => element.toDataURL());
  await page.getByRole("button", { name: "Blank outline" }).click();
  await expect.poll(() => map.evaluate((element: HTMLCanvasElement) => element.toDataURL())).not.toBe(overlay);
  await page.getByRole("button", { name: "Photo overlay" }).click();
  await expect.poll(() => map.evaluate((element: HTMLCanvasElement) => element.toDataURL())).toBe(overlay);
  await capture(page, "02-result-heatmap.png");

  const include = page.getByRole("checkbox", { name: "Include the photo beneath the heatmap" });
  await expect(include).not.toBeChecked();
  async function download() {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download evidence PDF" }).click();
    const file = await pending;
    const chunks = [];
    for await (const chunk of await file.createReadStream()) chunks.push(chunk);
    return { file, bytes: Buffer.concat(chunks) };
  }
  const outline = await download();
  const doc = await PDFDocument.load(outline.bytes);
  expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
  expect(doc.catalog.lookup(PDFName.of("Names"), PDFDict).has(PDFName.of("EmbeddedFiles"))).toBe(true);
  if (demoPdf) await outline.file.saveAs(demoPdf);
  await context.setOffline(true);
  await include.check();
  const withPhoto = await download();
  expect(withPhoto.bytes.length).toBeGreaterThan(outline.bytes.length);
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  const paths = await page.evaluate(async () => {
    const entries = await Promise.all((await caches.keys()).map(async (key) => (await caches.open(key)).keys()));
    return entries.flat().map((entry) => new URL(entry.url).pathname);
  });
  expect(paths.length).toBeGreaterThan(0);
  expect(paths.every((path) => path.startsWith("/_next/static/") || [
    "/", "/hi/", "/guidance/", "/hi/guidance/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png",
  ].includes(path))).toBe(true);
});

test("the intimate and minor answers open guidance before a file can be selected", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await answer(page, "Is this an intimate image?", "Yes");
  await expect(page.getByRole("link", { name: "StopNCII.org" })).toBeVisible();
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Download evidence PDF" })).toHaveCount(0);
  await page.getByRole("button", { name: "Check another photo" }).click();
  await answer(page, "Could anyone in the photo be under 18?", "Not sure");
  await expect(page.getByRole("link", { name: "Take It Down" })).toBeVisible();
  await expect(page.locator("input[type=file]")).toHaveCount(0);
});

test("guidance opens in English and Hindi, including offline after first load", async ({ page, context }) => {
  await page.goto("/guidance/");
  await expect(page.getByRole("heading", { name: "Reporting guide", exact: true })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("link", { name: "Call 1930" })).toHaveAttribute("href", "tel:1930");
  await capture(page, "04-guidance-en.png");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.getByRole("link", { name: "हिन्दी" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "शिकायत का मार्गदर्शन", exact: true })).toBeVisible();
  await capture(page, "05-guidance-hi.png");
  await page.getByRole("link", { name: "गरिमा रक्षा", exact: true }).click();
  await expect(page.getByRole("heading", { name: "फ़ोटो की जाँच करें", exact: true })).toBeVisible();
  const fixture = await shapeFixture(page, "image/png");
  await answer(page, "क्या आपकी उम्र 18 साल या उससे अधिक है?", "हाँ");
  await answer(page, "क्या फ़ोटो में कोई 18 साल से कम उम्र का हो सकता है?", "नहीं");
  await answer(page, "क्या यह निजी अंतरंग तस्वीर है?", "नहीं");
  await page.getByRole("checkbox", { name: /सहमति/ }).check();
  await page.locator("input[type=file]").setInputFiles(fixture);
  await page.getByRole("button", { name: "इसी डिवाइस पर जाँच करें" }).click();
  await expect(page.getByRole("heading", { name: "नतीजा अनिर्णायक" })).toBeVisible();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "सबूत की PDF डाउनलोड करें" }).click();
  expect((await pending).suggestedFilename()).toBe("garima-raksha-evidence.pdf");
});

for (const format of ["png", "webp"]) {
  test(`decodes and analyses a synthetic ${format.toUpperCase()} in the browser`, async ({ page }) => {
    await page.goto("/");
    const fixture = await shapeFixture(page, `image/${format}`);
    await eligible(page);
    await page.locator("input[type=file]").setInputFiles(fixture);
    await page.getByRole("button", { name: "Analyse on this device" }).click();
    await expect(page.getByRole("heading", { name: "Inconclusive" })).toBeVisible();
  });
}
