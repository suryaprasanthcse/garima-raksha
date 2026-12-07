import { load } from "exifreader";
import { sha256 } from "../hash/sha256";
import { ImageError, MAX_BYTES, readImageHeader } from "./headers";
import { jpegDifference, noiseResidual, signalHeat } from "./signals";

export const version = "M0-demo.1";
const MAP_LONG_SIDE = 640;

function cleanTag(value?: string) {
  return value?.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, 96) || null;
}

function readMetadata(bytes: ArrayBuffer) {
  try {
    const { exif, png } = load(bytes, {
      expanded: true,
      includeTags: {
        exif: ["Make", "Model", "DateTimeOriginal", "Software", "GPSLatitude", "GPSLongitude"],
        png: ["Software"],
      },
    });
    return {
      cameraMake: cleanTag(exif?.Make?.description),
      cameraModel: cleanTag(exif?.Model?.description),
      capturedAt: cleanTag(exif?.DateTimeOriginal?.description),
      software: cleanTag(exif?.Software?.description ?? png?.Software?.description),
      gpsPresent: Boolean(exif?.GPSLatitude || exif?.GPSLongitude),
      metadataReadable: true,
    };
  } catch {
    return {
      cameraMake: null, cameraModel: null, capturedAt: null, software: null,
      gpsPresent: false, metadataReadable: false,
    };
  }
}

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  return element;
}

async function drawLocalBlob(blob: Blob, draw: (image: HTMLImageElement) => void) {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    draw(image);
  } catch (error) {
    if (error instanceof ImageError) throw error;
    throw new ImageError("E-DECODE");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function jpegBlob(source: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    source.toBlob((blob) => {
      if (blob?.type === "image/jpeg") resolve(blob);
      else reject(new ImageError("E-DECODE"));
    }, "image/jpeg", .90);
  });
}

export async function analysePhoto(file: File) {
  if (file.size > MAX_BYTES) throw new ImageError("E-SIZE");
  const bytes = await file.arrayBuffer();
  const header = readImageHeader(bytes);
  const checksum = await sha256(bytes);
  const metadata = readMetadata(bytes);
  const preview = canvas(1, 1);
  let orientedWidth = header.width;
  let orientedHeight = header.height;
  await drawLocalBlob(new Blob([bytes], { type: header.mime }), (image) => {
    orientedWidth = image.naturalWidth;
    orientedHeight = image.naturalHeight;
    const scale = Math.min(1, MAP_LONG_SIDE / Math.max(orientedWidth, orientedHeight));
    preview.width = Math.max(1, Math.round(orientedWidth * scale));
    preview.height = Math.max(1, Math.round(orientedHeight * scale));
    const context = preview.getContext("2d", { alpha: false, willReadFrequently: true })!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, preview.width, preview.height);
    context.drawImage(image, 0, 0, preview.width, preview.height);
  });
  const { width, height } = preview;
  const sample = preview.getContext("2d")!.getImageData(0, 0, width, height);
  const resaved = canvas(width, height).getContext("2d", { willReadFrequently: true })!;
  await drawLocalBlob(await jpegBlob(preview), (image) => resaved.drawImage(image, 0, 0));
  const ela = jpegDifference(sample.data, resaved.getImageData(0, 0, width, height).data);
  const noise = noiseResidual(sample.data, width, height);
  const reencodeHint = header.mime === "image/jpeg" && Boolean(
    metadata.software && /photoshop|lightroom|gimp|snapseed|affinity|imagemagick/i.test(metadata.software),
  );
  const lowResolution = Math.min(header.width, header.height) < 256;
  const coarseJpeg = (header.jpegQuantisation ?? 0) >= 60;
  return {
    checksum, time: new Date().toISOString(), mime: header.mime, size: file.size,
    width: orientedWidth, height: orientedHeight, metadata, reencodeHint, lowResolution, coarseJpeg,
    // The available metadata can describe an encoder, but cannot establish pixel manipulation.
    verdict: "inconclusive" as const,
    band: "B3" as const,
    preview,
    heat: signalHeat(ela, noise),
  };
}

export type Analysis = Awaited<ReturnType<typeof analysePhoto>>;

export function paintMap(result: Analysis, includePhoto: boolean) {
  const { width, height } = result.preview;
  const layer = canvas(width, height);
  const context = layer.getContext("2d")!;
  const colours = context.createImageData(width, height);
  for (let index = 0; index < result.heat.length; index++) {
    const value = result.heat[index];
    const offset = index * 4;
    colours.data[offset] = value > 128 ? 255 : 16;
    colours.data[offset + 1] = value > 128 ? 162 : 182;
    colours.data[offset + 2] = value > 128 ? 32 : 221;
    colours.data[offset + 3] = Math.min(224, Math.round(value * 1.08));
  }
  context.putImageData(colours, 0, 0);
  const rendered = canvas(width, height);
  const surface = rendered.getContext("2d")!;
  if (includePhoto) {
    surface.drawImage(result.preview, 0, 0);
  } else {
    surface.fillStyle = "#edf4f1";
    surface.fillRect(0, 0, width, height);
  }
  surface.drawImage(layer, 0, 0);
  surface.strokeStyle = "#477569";
  surface.strokeRect(.5, .5, width - 1, height - 1);
  return rendered;
}
