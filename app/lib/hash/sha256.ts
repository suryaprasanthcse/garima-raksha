import { ImageError } from "../forensics/headers";

export async function sha256(bytes: ArrayBuffer) {
  if (!globalThis.crypto?.subtle) throw new ImageError("E-CRYPTO");
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
