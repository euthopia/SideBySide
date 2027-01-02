import {
  type FilmId,
  type FilmStrength,
  FRAME_ASPECT,
  HALF_ASPECT,
} from "@shared/booth/vocabulary.ts";
import type { StripRow } from "../booth/contracts.ts";
import { type Canvas, createCanvas, isolated, type Pen, release } from "./canvas.ts";
import { developFilm, matchLight } from "./film.ts";
import { FILMS, type Film } from "./films.ts";
import { centreCrop, type Rect, splitAtSeam } from "./geometry.ts";

/** Which film, and how much of it. A whole strip's content will do. */
export interface Development {
  readonly film: FilmId;
  readonly strength?: FilmStrength;
}

const AMOUNT: Readonly<Record<FilmStrength, number>> = { light: 0.4, medium: 0.7, full: 1 };

function copyOf(source: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, pen } = createCanvas(source.width, source.height);
  pen.drawImage(source, 0, 0);
  return canvas;
}

/** Decodes a row and develops it at the exact size it will be printed. */
export async function developRow(
  row: StripRow,
  size: { width: number; height: number },
  seed: number,
  { film, strength = "full" }: Development,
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
  const isPartial = film !== "original" && strength !== "full";
  const before = isPartial ? copyOf(canvas) : null;
  const image = pen.getImageData(0, 0, canvas.width, canvas.height);
  // The original leaves each room as it was. Every other film is one look laid over both.
  if (film !== "original" && row.kind === "split") matchLight(image.data, canvas.width);
  developFilm(image.data, canvas.width, seed, film);
  pen.putImageData(image, 0, 0);
  if (film !== "original") finish(canvas, pen, FILMS[film]);
  if (before) {
    // What the film leaves of the photo as it was.
    isolated(pen, () => {
      pen.globalAlpha = 1 - AMOUNT[strength];
      pen.drawImage(before, 0, 0);
    });
    release(before);
  }
  return canvas;
}

/** What light does in the lens, rather than on the film: a glow, and darker corners. */
function finish(canvas: HTMLCanvasElement, pen: Pen, film: Film): void {
  const { width, height } = canvas;
  if (film.bloom > 0) {
    // Shrinking and stretching blurs in every browser. Canvas filters are missing from some iPhones.
    const small = createCanvas(Math.max(width / 32, 4), Math.max(height / 32, 3));
    small.pen.drawImage(canvas, 0, 0, small.canvas.width, small.canvas.height);
    isolated(pen, () => {
      pen.globalCompositeOperation = "screen";
      pen.globalAlpha = film.bloom;
      pen.drawImage(small.canvas, 0, 0, width, height);
    });
  }
  if (film.falloff > 0) {
    const reach = Math.hypot(width, height) / 2;
    const corners = pen.createRadialGradient(
      width / 2,
      height / 2,
      reach * 0.45,
      width / 2,
      height / 2,
      reach,
    );
    corners.addColorStop(0, "rgb(20 4 8 / 0)");
    corners.addColorStop(1, `rgb(20 4 8 / ${film.falloff})`);
    pen.fillStyle = corners;
    pen.fillRect(0, 0, width, height);
  }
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
