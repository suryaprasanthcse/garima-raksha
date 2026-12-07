import type { messages } from "../../components/site-header";
import type { Analysis } from "./analyse";

export function findingLines(result: Analysis, text: typeof messages.en) {
  const { metadata } = result;
  const lines = [];
  const camera = [metadata.cameraMake, metadata.cameraModel].filter(Boolean).join(" ");
  if (!metadata.metadataReadable) lines.push(text.metadataUnavailable);
  lines.push(camera ? `${text.camera} — ${camera}` : text.noCamera);
  if (metadata.software) lines.push(`${text.software} — ${metadata.software}`);
  if (metadata.capturedAt) lines.push(`${text.capture} — ${metadata.capturedAt}`);
  if (metadata.gpsPresent) lines.push(text.gps);
  if (result.reencodeHint) lines.push(text.reencode);
  if (result.lowResolution) lines.push(text.lowResolution);
  if (result.coarseJpeg) lines.push(text.coarseJpeg);
  return lines;
}
