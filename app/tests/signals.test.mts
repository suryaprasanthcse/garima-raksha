import assert from "node:assert/strict";
import test from "node:test";
import { ImageError, readImageHeader } from "../lib/forensics/headers.ts";
import { jpegDifference, noiseResidual, signalHeat } from "../lib/forensics/signals.ts";

function pngHeader(width: number, height: number, animated = false) {
  const bytes = new ArrayBuffer(45);
  const view = new DataView(bytes);
  view.setUint32(0, 0x89504e47);
  view.setUint32(4, 0x0d0a1a0a);
  view.setUint32(8, 13);
  view.setUint32(12, 0x49484452);
  view.setUint32(16, width);
  view.setUint32(20, height);
  view.setUint32(37, animated ? 0x6163544c : 0x49444154);
  return bytes;
}

test("sniffs dimensions and refuses unsupported, oversized or animated inputs", () => {
  assert.deepEqual(readImageHeader(pngHeader(512, 320)), { mime: "image/png", width: 512, height: 320 });
  assert.throws(() => readImageHeader(new ArrayBuffer(20)), new ImageError("E-TYPE"));
  assert.throws(() => readImageHeader(pngHeader(20_000, 20_000)), new ImageError("E-BOMB"));
  assert.throws(() => readImageHeader(pngHeader(400, 400, true)), new ImageError("E-ANIM"));
  assert.throws(() => readImageHeader(new ArrayBuffer(15_000_001)), new ImageError("E-SIZE"));
});

test("reads JPEG quantisation and WebP dimensions from their byte headers", () => {
  const jpeg = Uint8Array.from([
    0xff, 0xd8, 0xff, 0xdb, 0, 67, 0, ...Array(64).fill(72),
    0xff, 0xc0, 0, 11, 8, 1, 44, 2, 0, 1, 1, 17, 0, 0xff, 0xd9,
  ]);
  assert.deepEqual(readImageHeader(jpeg.buffer), {
    mime: "image/jpeg", width: 512, height: 300, jpegQuantisation: 72,
  });
  const webp = new ArrayBuffer(30);
  const view = new DataView(webp);
  view.setUint32(0, 0x52494646);
  view.setUint32(8, 0x57454250);
  view.setUint32(12, 0x56503858);
  view.setUint8(24, 199);
  view.setUint8(27, 99);
  assert.deepEqual(readImageHeader(webp), { mime: "image/webp", width: 200, height: 100 });
});

test("flat pixels and matching re-saves produce no heat; a local peak contributes", () => {
  const flat = new Uint8ClampedArray(5 * 5 * 4).fill(32);
  assert.deepEqual(noiseResidual(flat, 5, 5), new Uint8Array(25));
  const changed = new Uint8ClampedArray(flat);
  changed.set([132, 132, 132, 32], 12 * 4);
  const residual = noiseResidual(changed, 5, 5);
  const difference = jpegDifference(flat, changed);
  assert.equal(residual[12], 100);
  assert.equal(difference[12], 100);
  assert.equal(signalHeat(difference, residual)[12], 255);
  assert.equal(signalHeat(difference, residual)[11], 0);
});
