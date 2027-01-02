import type { Pen } from "../canvas.ts";
import { paintSplitFooter } from "../footer.ts";
import type { PrintLayout } from "../geometry.ts";
import { drawLines } from "../lettering.ts";
import { COLOURS } from "../palette.ts";
import type { FramePainter } from "./painter.ts";

const HOLE = { width: 36, height: 50, radius: 9, inset: 20 };
/** Near enough. It stretches a little, so the last hole ends where the photos do. */
const HOLE_PITCH = 88;

/** A strip of developed film: punched edges beside the photos and amber edge print between them. */
export const midnightFlash: FramePainter = {
  paper: COLOURS.midnight,
  seam: COLOURS.midnight,
  accent: COLOURS.edgePrint,
  photoRadius: 4,

  paintGround(pen, layout) {
    pen.fillStyle = COLOURS.midnight;
    pen.fillRect(0, 0, layout.width, layout.height);
    paintPerforations(pen, layout);
    paintEdgePrint(pen, layout);
  },

  paintFooter(pen, layout, caption) {
    paintSplitFooter(pen, layout, caption, {
      inks: { strong: COLOURS.paper, soft: COLOURS.midnightSoft, heart: COLOURS.flashRed },
    });
  },
};

/** An even pitch across all rows, so the holes run on as they would on a real roll. */
function paintPerforations(pen: Pen, layout: PrintLayout): void {
  const { photos, width, footer } = layout;
  const top = photos[0]?.y ?? 0;
  const count = Math.round((footer.y - top) / HOLE_PITCH);
  const pitch = (footer.y - top) / count;
  pen.fillStyle = COLOURS.ivory;
  for (let index = 0; index < count; index++) {
    const y = top + (index + 0.5) * pitch - HOLE.height / 2;
    for (const x of [HOLE.inset, width - HOLE.inset - HOLE.width]) {
      pen.beginPath();
      pen.roundRect(x, y, HOLE.width, HOLE.height, HOLE.radius);
      pen.fill();
    }
  }
}

function paintEdgePrint(pen: Pen, { photos }: PrintLayout): void {
  for (const [index, photo] of photos.entries()) {
    const middle = photo.y - 17;
    const line = { font: "plain", size: 21, colour: COLOURS.edgePrint, leading: 0 } as const;
    drawLines(pen, [{ ...line, text: `${index + 1}` }], { x: photo.x, middle, align: "left" });
    drawLines(pen, [{ ...line, text: `${index + 1}A` }], {
      x: photo.x + photo.width,
      middle,
      align: "right",
    });
    pen.fillStyle = COLOURS.edgePrint;
    const arrow = { x: photo.x + 26, y: middle };
    pen.beginPath();
    pen.moveTo(arrow.x, arrow.y - 7);
    pen.lineTo(arrow.x + 13, arrow.y);
    pen.lineTo(arrow.x, arrow.y + 7);
    pen.fill();
  }
}
