import { isolated, type Pen } from "../canvas.ts";
import { paintSplitFooter } from "../footer.ts";
import type { PrintLayout } from "../geometry.ts";
import { paintSolidHeart } from "../marks.ts";
import { COLOURS } from "../palette.ts";
import type { FramePainter } from "./painter.ts";
import { paintPaper } from "./paper.ts";

const KEYLINE_OFFSET = 12;

/** Warm paper, an engraved keyline around each photo, and one seal in cherry ink. */
export const ivoryClassic: FramePainter = {
  paper: COLOURS.ivory,
  seam: COLOURS.ivory,
  accent: COLOURS.cherry,
  photoRadius: 0,

  paintGround(pen, layout) {
    paintPaper(pen, layout, COLOURS.ivory, COLOURS.cocoa);
    isolated(pen, () => {
      pen.strokeStyle = COLOURS.ink;
      pen.globalAlpha = 0.45;
      pen.lineWidth = 2;
      for (const photo of layout.photos) {
        pen.strokeRect(
          photo.x - KEYLINE_OFFSET,
          photo.y - KEYLINE_OFFSET,
          photo.width + 2 * KEYLINE_OFFSET,
          photo.height + 2 * KEYLINE_OFFSET,
        );
      }
    });
    paintSeal(pen, layout);
  },

  paintFooter(pen, layout, caption) {
    paintSplitFooter(pen, layout, caption, {
      inks: { strong: COLOURS.ink, soft: COLOURS.inkSoft, heart: COLOURS.cherry },
    });
  },
};

/** A small square seal at the top edge, like the maker's mark on a print. */
function paintSeal(pen: Pen, layout: PrintLayout): void {
  const size = 30;
  const centre = { x: layout.seamX, y: 31 };
  isolated(pen, () => {
    pen.translate(centre.x, centre.y);
    pen.rotate(-0.05);
    pen.fillStyle = COLOURS.cherry;
    pen.beginPath();
    pen.roundRect(-size / 2, -size / 2, size, size, 5);
    pen.fill();
    paintSolidHeart(pen, { x: 0, y: 1, size: 17 }, COLOURS.ivory);
  });
}
