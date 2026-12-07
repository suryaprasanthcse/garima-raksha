export function jpegDifference(original: Uint8ClampedArray, resaved: Uint8ClampedArray) {
  const difference = new Uint8Array(original.length / 4);
  for (let index = 0; index < difference.length; index++) {
    const start = index * 4;
    difference[index] = Math.max(
      Math.abs(original[start] - resaved[start]),
      Math.abs(original[start + 1] - resaved[start + 1]),
      Math.abs(original[start + 2] - resaved[start + 2]),
    );
  }
  return difference;
}

export function noiseResidual(pixels: Uint8ClampedArray, width: number, height: number) {
  const luma = new Uint8Array(width * height);
  for (let index = 0; index < luma.length; index++) {
    const offset = index * 4;
    luma[index] = Math.round(pixels[offset] * .299 + pixels[offset + 1] * .587 + pixels[offset + 2] * .114);
  }
  const residual = new Uint8Array(luma.length);
  const window = new Uint8Array(9);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const index = y * width + x;
      window.set(luma.subarray(index - width - 1, index - width + 2), 0);
      window.set(luma.subarray(index - 1, index + 2), 3);
      window.set(luma.subarray(index + width - 1, index + width + 2), 6);
      window.sort();
      residual[index] = Math.abs(luma[index] - window[4]);
    }
  }
  return residual;
}

export function signalHeat(ela: Uint8Array, noise: Uint8Array) {
  const heat = new Uint8Array(ela.length);
  for (let index = 0; index < heat.length; index++) {
    heat[index] = Math.min(255, Math.max(0, (ela[index] - 5) * 13, (noise[index] - 9) * 8));
  }
  return heat;
}
