import { PDFDocument, StandardFonts, rgb, type PDFPage } from "pdf-lib";
import { messages, type Locale } from "../../components/site-header";
import { paintMap, version, type Analysis } from "../forensics/analyse";
import { findingLines } from "../forensics/findings";
import { sha256 } from "../hash/sha256";

const width = 595.28;
const height = 841.89;
const margin = 40;
const column = width - margin * 2;
const ink = rgb(.07, .18, .16);
const muted = rgb(.28, .37, .34);
const green = rgb(.04, .34, .28);

function wrap(text: string, limit: number, measure: (value: string) => number) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (line && measure(joined) > limit) {
      lines.push(line);
      line = word;
    } else {
      line = joined;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function createEvidencePdf(result: Analysis, includePhoto: boolean, lang: Locale) {
  const summary = {
    version,
    measuredAt: result.time,
    file: {
      sha256: result.checksum,
      mime: result.mime,
      size: result.size,
      width: result.width,
      height: result.height,
    },
    verdict: result.verdict,
    band: result.band,
    calibrated: false,
    metadata: result.metadata,
    findings: { en: findingLines(result, messages.en), hi: findingLines(result, messages.hi) },
    heatmapMode: includePhoto ? "photo-overlay" : "blank-outline",
  };
  const attachment = new TextEncoder().encode(JSON.stringify(summary, null, 2));
  const attachmentHash = await sha256(attachment.buffer);
  const doc = await PDFDocument.create();
  doc.setTitle("Garima Raksha | Evidence kit");
  doc.setCreator("Garima Raksha");
  await doc.attach(attachment, "result.json", { mimeType: "application/json" });
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);
  let page: PDFPage;
  let y = 0;

  function newPage() {
    page = doc.addPage([width, height]);
    page.drawRectangle({ x: 0, y: height - 8, width, height: 8, color: green });
    y = height - 46;
  }

  function room(amount: number) {
    if (y - amount < 64) newPage();
  }

  async function line(text: string, size = 11, emphasis = false) {
    const font = emphasis ? bold : regular;
    if (/^[ -~]+$/.test(text) && !text.split(/\s+/).some((word) => font.widthOfTextAtSize(word, size) > column)) {
      for (const row of wrap(text, column, (value) => font.widthOfTextAtSize(value, size))) {
        room(size + 5);
        y -= size;
        page.drawText(row, { x: margin, y, size, font, color: emphasis ? green : ink });
        y -= 5;
      }
      return;
    }

    // The browser shapes Devanagari before the PDF embeds the resulting lines.
    await document.fonts.ready;
    const canvas = document.createElement("canvas");
    const scale = 3;
    canvas.width = Math.ceil(column * scale);
    const style = `${emphasis ? 650 : 400} ${size * scale}px "Nirmala UI", "Noto Sans Devanagari", system-ui, sans-serif`;
    let context = canvas.getContext("2d")!;
    context.font = style;
    const rows = wrap(text, (column - 5) * scale, (value) => context.measureText(value).width);
    for (const row of rows) {
      const rowHeight = size + 6;
      canvas.height = Math.ceil(rowHeight * scale);
      context = canvas.getContext("2d")!;
      context.font = style;
      context.fillStyle = emphasis ? "#0a5747" : "#122e29";
      context.textBaseline = "middle";
      context.fillText(row, 0, canvas.height / 2, canvas.width);
      const embedded = await doc.embedPng(canvas.toDataURL("image/png"));
      room(rowHeight);
      y -= rowHeight;
      page.drawImage(embedded, { x: margin, y, width: column, height: rowHeight });
    }
  }

  newPage();
  const copy = messages[lang];
  const isHindi = lang === "hi";
  await line("GARIMA RAKSHA", 12, true);
  await line(copy.evidence, 30, true);
  await line(`${copy.prototype} | ${copy.inconclusive} (B3)`, 12, true);
  await line(messages.en.disclaimer);
  await line(messages.hi.disclaimer);
  y -= 10;
  await line(`${isHindi ? "डिवाइस का समय" : "Device time"} (UTC)  ${result.time}`);
  await line(`${isHindi ? "फ़ाइल" : "Media"}  ${result.mime}  |  ${result.width} x ${result.height} px  |  ${result.size} bytes`);
  await line(copy.fileHash, 11, true);
  y -= 12;
  page!.drawText(result.checksum, { x: margin, y, size: 11, font: mono, color: ink });
  y -= 18;

  const map = await doc.embedPng(paintMap(result, includePhoto).toDataURL("image/png"));
  const display = map.scaleToFit(column, 216);
  await line(`${copy.heatmap} · ${includePhoto ? copy.overlay : copy.outline}`, 13, true);
  room(display.height);
  y -= display.height;
  page!.drawImage(map, { x: margin, y, ...display });
  y -= 9;
  await line(copy.mapHelp, 10);
  y -= 9;
  await line(copy.findings, 14, true);
  for (const finding of summary.findings[lang]) await line(finding);
  await line(copy.metadataCaveat, 10);
  y -= 10;
  await line(isHindi ? "मूल फ़ाइल के SHA-256 से ऊपर दिया गया हैश मिलाएँ।" :
    "Verify the hash against the original file.", 10, true);
  await line("Windows: certutil -hashfile <file> SHA256", 10);
  await line("Linux: sha256sum <file>    |    macOS: shasum -a 256 <file>", 10);

  for (const [index, sheet] of doc.getPages().entries()) {
    sheet.drawLine({ start: { x: margin, y: 55 }, end: { x: width - margin, y: 55 }, thickness: .7, color: muted });
    sheet.drawText(`Local prototype ${version}  |  Page ${index + 1} of ${doc.getPageCount()}`,
      { x: margin, y: 41, font: regular, size: 8, color: muted });
    sheet.drawText(`result.json SHA-256: ${attachmentHash}`, { x: margin, y: 28, font: mono, size: 8, color: muted });
  }
  return doc.save();
}

export async function downloadEvidence(result: Analysis, includePhoto: boolean, lang: Locale) {
  const bytes = await createEvidencePdf(result, includePhoto, lang);
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "garima-raksha-evidence.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
