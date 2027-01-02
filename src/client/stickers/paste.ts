import { createCanvas, isolated, toFinalJpeg } from "../strip/index.ts";
import { artPicture } from "./art.ts";
import type { Sticker } from "./table.ts";

/** The picture with its stickers on, at full size. The picture itself is left alone. */
export async function pasteStickers(picture: Blob, stickers: readonly Sticker[]): Promise<Blob> {
  const [ground, ...art] = await Promise.all([
    createImageBitmap(picture),
    ...stickers.map(async (sticker) =>
      createImageBitmap(await (await fetch(artPicture(sticker.art))).blob()),
    ),
  ]);
  const { canvas, pen } = createCanvas(ground.width, ground.height);
  pen.drawImage(ground, 0, 0);
  for (const [index, { x, y, size, turn }] of stickers.entries()) {
    const image = art[index];
    if (!image) continue;
    const width = size * canvas.width;
    const height = (width * image.height) / image.width;
    isolated(pen, () => {
      pen.translate(x * canvas.width, y * canvas.height);
      pen.rotate((turn * Math.PI) / 180);
      pen.drawImage(image, -width / 2, -height / 2, width, height);
    });
  }
  for (const bitmap of [ground, ...art]) bitmap.close();
  return toFinalJpeg(canvas);
}
