import { createCanvas, toFinalJpeg } from "./canvas.ts";

/** Each try is this much smaller. Small steps, so no more is lost than has to be. */
const SHRINK = 0.85;

/** The same picture, only as much smaller as it has to be to fit. */
export async function jpegWithin(picture: Blob, maxBytes: number): Promise<Blob> {
  if (picture.size <= maxBytes) return picture;
  const bitmap = await createImageBitmap(picture);
  let fitted = picture;
  for (let scale = 1; fitted.size > maxBytes; scale *= SHRINK) {
    const { canvas, pen } = createCanvas(bitmap.width * scale, bitmap.height * scale);
    pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    fitted = await toFinalJpeg(canvas);
  }
  bitmap.close();
  return fitted;
}

let lastThumbnail: Promise<unknown> = Promise.resolve();

/**
 * A small copy. A wall of full prints would take more memory than a phone has, and so would opening
 * several at once to make them small, so they wait for each other.
 */
export function thumbnail(picture: Blob, width: number): Promise<Blob> {
  const made = lastThumbnail.then(() => shrinkTo(picture, width));
  lastThumbnail = made.catch(() => undefined);
  return made;
}

async function shrinkTo(picture: Blob, width: number): Promise<Blob> {
  const bitmap = await createImageBitmap(picture);
  const scale = Math.min(1, width / bitmap.width);
  const { canvas, pen } = createCanvas(bitmap.width * scale, bitmap.height * scale);
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return toFinalJpeg(canvas);
}
