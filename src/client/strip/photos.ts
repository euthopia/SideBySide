import { FRAME_ASPECT, HALF_ASPECT } from "@shared/booth/vocabulary.ts";
import type { StripRow } from "../booth/contracts.ts";
import { type Canvas, createCanvas, type Pen } from "./canvas.ts";
import { developFilm } from "./film.ts";
import { centreCrop, type Rect, splitAtSeam } from "./geometry.ts";

/** Decodes a row and develops it at the exact size it will be printed. */
export async function developRow(
  row: StripRow,
  size: { width: number; height: number },
  seed: number,
): Promise<HTMLCanvasElement> {
  const { canvas, pen }: Canvas = createCanvas(size.width, size.height);
  const frame = { x: 0, y: 0, width: canvas.width, height: canvas.height };
  if (row.kind === "full") {
    await drawPhoto(pen, row.photo, frame, FRAME_ASPECT);
  } else {
    const { left, right } = splitAtSeam(frame);
    await Promise.all([
      drawPhoto(pen, row.left, left, HALF_ASPECT),
      drawPhoto(pen, row.right, right, HALF_ASPECT),
    ]);
  }
  const image = pen.getImageData(0, 0, canvas.width, canvas.height);
  developFilm(image.data, canvas.width, seed);
  pen.putImageData(image, 0, 0);
  return canvas;
}

async function drawPhoto(pen: Pen, photo: Blob, target: Rect, aspect: number): Promise<void> {
  const bitmap = await createImageBitmap(photo);
  const crop = centreCrop(bitmap, aspect);
  pen.drawImage(
    bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    target.x,
    target.y,
    target.width,
    target.height,
  );
  bitmap.close();
}
