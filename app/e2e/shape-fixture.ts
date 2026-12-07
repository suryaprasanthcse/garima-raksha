import type { Page } from "@playwright/test";

export async function shapeFixture(page: Page, mimeType = "image/jpeg") {
  const buffer = Buffer.from(await page.evaluate(async (mime) => {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 350;
    const ctx = canvas.getContext("2d")!;
    const backdrop = ctx.createLinearGradient(0, 0, 560, 350);
    backdrop.addColorStop(0, "#092a37");
    backdrop.addColorStop(.6, "#286e6f");
    backdrop.addColorStop(1, "#b7cfaf");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, 560, 350);

    ctx.fillStyle = "#ffc777";
    ctx.beginPath();
    ctx.moveTo(173, 301);
    ctx.lineTo(281, 68);
    ctx.lineTo(371, 301);
    ctx.fill();
    ctx.fillStyle = "#d4e6bf";
    ctx.fillRect(392, 43, 105, 69);

    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 56, 146, 124);
    ctx.clip();
    ctx.fillStyle = "#4f9990";
    ctx.fillRect(40, 56, 146, 124);
    for (let x = -100; x < 220; x += 7) {
      ctx.strokeStyle = x % 3 === 0 ? "#f0ad71" : "#12353e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 188);
      ctx.lineTo(x + 147, 47);
      ctx.stroke();
    }
    ctx.restore();

    const encode = (type: string, quality: number) => new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((image) => image ? resolve(image) : reject(new Error("Fixture encoding failed")), type, quality);
    });
    const first = await createImageBitmap(await encode("image/jpeg", .84));
    ctx.drawImage(first, 0, 0);
    first.close();
    const patch = ctx.getImageData(46, 61, 128, 108);
    ctx.putImageData(patch, 337, 173);
    return [...new Uint8Array(await (await encode(mime, .68)).arrayBuffer())];
  }, mimeType));

  if (mimeType !== "image/jpeg") {
    return { name: `shapes.${mimeType.split("/")[1]}`, mimeType, buffer };
  }
  const software = Buffer.from("GIMP (synthetic fixture)\0", "ascii");
  const tiff = Buffer.alloc(26);
  tiff.write("II", 0);
  tiff.writeUInt16LE(42, 2);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8);
  tiff.writeUInt16LE(0x0131, 10);
  tiff.writeUInt16LE(2, 12);
  tiff.writeUInt32LE(software.length, 14);
  tiff.writeUInt32LE(26, 18);
  const app1 = Buffer.concat([Buffer.from("Exif\0\0", "ascii"), tiff, software]);
  const marker = Buffer.from([0xff, 0xe1, 0, 0]);
  marker.writeUInt16BE(app1.length + 2, 2);
  return {
    name: "synthetic-shapes.jpg",
    mimeType,
    buffer: Buffer.concat([buffer.subarray(0, 2), marker, app1, buffer.subarray(2)]),
  };
}
