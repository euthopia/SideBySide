import { isolated, type Pen } from "../canvas.ts";
import { paintCentredFooter } from "../footer.ts";
import type { Point } from "../geometry.ts";
import { paintSolidHeart } from "../marks.ts";
import { COLOURS } from "../palette.ts";
import type { FramePainter } from "./painter.ts";

const STEP = 118;

/** A cherry ground with a printed trail of small cherries and hearts down both margins. */
export const cherryCrush: FramePainter = {
  paper: COLOURS.cherry,
  seam: COLOURS.paper,
  accent: COLOURS.blush,
  photoRadius: 26,

  paintGround(pen, layout) {
    pen.fillStyle = COLOURS.cherry;
    pen.fillRect(0, 0, layout.width, layout.height);
    const rows = Math.floor(layout.height / STEP);
    const top = (layout.height - (rows - 1) * STEP) / 2;
    for (let row = 0; row < rows; row++) {
      const y = top + row * STEP;
      const leftIsCherry = row % 2 === 0;
      const sway = leftIsCherry ? -5 : 5;
      paintMotif(pen, { x: layout.margin / 2 + sway, y }, leftIsCherry);
      paintMotif(pen, { x: layout.width - layout.margin / 2 + sway, y }, !leftIsCherry);
    }
  },

  paintFooter(pen, layout, caption) {
    paintCentredFooter(pen, layout, caption, {
      inks: { strong: COLOURS.paper, soft: COLOURS.blush, heart: COLOURS.blush },
    });
  },
};

function paintMotif(pen: Pen, at: Point, isCherry: boolean): void {
  if (isCherry) paintCherries(pen, at);
  else paintSolidHeart(pen, { ...at, size: 24, tilt: -0.12 }, COLOURS.blush);
}

/** Two cherries hanging from one stem, about 50 px tall, centred on the point. */
function paintCherries(pen: Pen, at: Point): void {
  isolated(pen, () => {
    pen.translate(at.x, at.y);
    pen.lineCap = "round";
    pen.strokeStyle = COLOURS.blush;
    pen.fillStyle = COLOURS.blush;
    pen.lineWidth = 2.6;
    pen.stroke(new Path2D("M6 -27 C-2 -16 -11 -8 -12 6 M6 -27 C10 -14 13 -6 12 11"));
    pen.fill(new Path2D("M6 -27 C14 -35 24 -33 28 -25 C20 -20 12 -21 6 -27 Z"));
    for (const [x, y] of [
      [-12, 15],
      [12, 20],
    ] as const) {
      pen.beginPath();
      pen.arc(x, y, 10.5, 0, Math.PI * 2);
      pen.fill();
      pen.beginPath();
      pen.strokeStyle = COLOURS.cherry;
      pen.lineWidth = 2;
      pen.arc(x, y, 6, Math.PI * 1.05, Math.PI * 1.45);
      pen.stroke();
    }
  });
}
