import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { shapeFixture } from "./shape-fixture.ts";

const destination = new URL("../../tmp_uploads/", import.meta.url);
const browser = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined });
try {
  const page = await browser.newPage({ offline: true });
  const fixture = await shapeFixture(page);
  await mkdir(destination, { recursive: true });
  await writeFile(new URL(fixture.name, destination), fixture.buffer);
  console.log(`Generated tmp_uploads/${fixture.name}`);
} finally {
  await browser.close();
}
