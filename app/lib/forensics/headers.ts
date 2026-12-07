export const MAX_BYTES = 15_000_000;
export const MAX_PIXELS = 40_000_000;
export type ErrorCode = "E-TYPE" | "E-SIZE" | "E-BOMB" | "E-DECODE" | "E-ANIM" | "E-CRYPTO";

export class ImageError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode) {
    super(code);
    this.code = code;
  }
}

type Mime = "image/jpeg" | "image/png" | "image/webp";

export type ImageHeader = {
  mime: Mime;
  width: number;
  height: number;
  jpegQuantisation?: number;
};

const sofMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function jpeg(view: DataView): ImageHeader {
  let width = 0, height = 0, jpegQuantisation: number | undefined;
  let cursor = 2;
  while (cursor < view.byteLength) {
    if (view.getUint8(cursor++) !== 0xff) break;
    while (cursor < view.byteLength && view.getUint8(cursor) === 0xff) cursor++;
    if (cursor + 3 > view.byteLength) break;
    const marker = view.getUint8(cursor++);
    if (marker === 0xda || marker === 0xd9) break;
    const length = view.getUint16(cursor);
    if (length < 2 || cursor + length > view.byteLength) throw new ImageError("E-DECODE");
    if (sofMarkers.has(marker) && length >= 8) {
      height = view.getUint16(cursor + 3);
      width = view.getUint16(cursor + 5);
    }
    if (marker === 0xdb && length >= 67 && view.getUint8(cursor + 2) === 0) {
      let sum = 0;
      for (let index = 0; index < 64; index++) sum += view.getUint8(cursor + 3 + index);
      jpegQuantisation = sum / 64;
    }
    cursor += length;
  }
  return { mime: "image/jpeg", width, height, jpegQuantisation };
}

function png(view: DataView): ImageHeader {
  if (view.byteLength < 33 || view.getUint32(8) !== 13 || view.getUint32(12) !== 0x49484452) {
    throw new ImageError("E-DECODE");
  }
  for (let cursor = 8; cursor + 12 <= view.byteLength;) {
    const length = view.getUint32(cursor);
    const type = view.getUint32(cursor + 4);
    if (type === 0x6163544c) throw new ImageError("E-ANIM"); // acTL, before IDAT.
    if (type === 0x49444154) break;
    cursor += length + 12;
  }
  return { mime: "image/png", width: view.getUint32(16), height: view.getUint32(20) };
}

function webp(view: DataView): ImageHeader {
  const widthAndHeight = (width: number, height: number): ImageHeader => ({
    mime: "image/webp", width, height,
  });
  if (view.byteLength < 25) throw new ImageError("E-DECODE");
  const type = view.getUint32(12);
  const at = (offset: number) => view.getUint8(offset);
  const uint24 = (offset: number) => at(offset) + (at(offset + 1) << 8) + (at(offset + 2) << 16);
  if (type === 0x56503858 && view.byteLength >= 30) { // VP8X
    if (at(20) & 2) throw new ImageError("E-ANIM");
    return widthAndHeight(uint24(24) + 1, uint24(27) + 1);
  }
  if (type === 0x5650384c && at(20) === 0x2f) { // VP8L
    const dimensions = view.getUint32(21, true);
    return widthAndHeight((dimensions & 0x3fff) + 1, ((dimensions >>> 14) & 0x3fff) + 1);
  }
  if (type === 0x56503820 && view.byteLength >= 30 && uint24(23) === 0x2a019d) { // VP8
    return widthAndHeight(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff);
  }
  throw new ImageError("E-DECODE");
}

export function readImageHeader(bytes: ArrayBuffer): ImageHeader {
  if (bytes.byteLength > MAX_BYTES) throw new ImageError("E-SIZE");
  if (bytes.byteLength < 12) throw new ImageError("E-TYPE");
  const view = new DataView(bytes);
  let header: ImageHeader;
  if (view.getUint16(0) === 0xffd8 && view.getUint8(2) === 0xff) {
    header = jpeg(view);
  } else if (view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    header = png(view);
  } else if (view.getUint32(0) === 0x52494646 && view.getUint32(8) === 0x57454250) {
    header = webp(view);
  } else {
    throw new ImageError("E-TYPE");
  }
  if (!header.width || !header.height) throw new ImageError("E-DECODE");
  if (header.width * header.height > MAX_PIXELS) throw new ImageError("E-BOMB");
  return header;
}
