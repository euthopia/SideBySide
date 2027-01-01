import type { StripContent } from "../booth/contracts.ts";
import { createCanvas, isolated, type Pen } from "./canvas.ts";
import type { Caption } from "./caption.ts";
import { FRAME_PAINTERS } from "./frames/index.ts";
import type { FramePainter } from "./frames/painter.ts";
import type { PrintLayout, Rect } from "./geometry.ts";

const SEAM_WIDTH = 2;

/** Draws whatever belongs in a photo's place: a developed photo, or a tint in a swatch. */
export type PaintPhoto = (pen: Pen, place: Rect, index: number) => void;

/** The one order every print is painted in: ground, photos, footer. */
export function paintPrint(
  pen: Pen,
  painter: FramePainter,
  layout: PrintLayout,
  caption: Caption,
  paintPhoto: PaintPhoto,
): void {
  isolated(pen, () => painter.paintGround(pen, layout));
  for (const [index, place] of layout.photos.entries()) {
    isolated(pen, () => {
      pen.beginPath();
      pen.roundRect(place.x, place.y, place.width, place.height, painter.photoRadius);
      pen.clip();
      paintPhoto(pen, place, index);
    });
  }
  isolated(pen, () => {
    const { footer } = layout;
    pen.beginPath();
    pen.rect(footer.x, footer.y, footer.width, footer.height);
    pen.clip();
    painter.paintFooter(pen, layout, caption);
  });
}

export function paintSeam(pen: Pen, place: Rect, colour: string): void {
  pen.fillStyle = colour;
  pen.fillRect(place.x + place.width / 2 - SEAM_WIDTH / 2, place.y, SEAM_WIDTH, place.height);
}

/** Composes developed photos into a finished print, `scale` device pixels to one layout pixel. */
export function composePrint(
  content: StripContent,
  layout: PrintLayout,
  photos: readonly HTMLCanvasElement[],
  scale = 1,
): HTMLCanvasElement {
  const painter = FRAME_PAINTERS[content.frame];
  const { canvas, pen } = createCanvas(layout.width * scale, layout.height * scale);
  pen.scale(scale, scale);
  paintPrint(pen, painter, layout, content, (photoPen, place, index) => {
    const photo = photos[index];
    if (photo) photoPen.drawImage(photo, place.x, place.y, place.width, place.height);
    if (content.rows[index]?.kind === "split") paintSeam(photoPen, place, painter.seam);
  });
  return canvas;
}
