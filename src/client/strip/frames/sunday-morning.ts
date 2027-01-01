import { isolated, type Pen } from "../canvas.ts";
import { paintCentredFooter } from "../footer.ts";
import type { PrintLayout, Rect } from "../geometry.ts";
import { COLOURS } from "../palette.ts";
import type { FramePainter } from "./painter.ts";

const CHECK = 36;
const MAT = 12;
const SCALLOP = 14;

/** Soft woven gingham, the photos on a cream mat, and a scalloped label with a running stitch. */
export const sundayMorning: FramePainter = {
  paper: COLOURS.paper,
  seam: COLOURS.paper,
  accent: COLOURS.cherry,
  photoRadius: 10,

  paintGround(pen, layout) {
    paintGingham(pen, layout);
    paintMat(pen, layout);
  },

  paintFooter(pen, layout, caption) {
    const { footer, margin } = layout;
    const label = {
      x: margin - MAT,
      y: footer.y + 38,
      width: footer.width - 2 * (margin - MAT),
      height: footer.height - 66,
    };
    paintLabel(pen, label);
    paintCentredFooter(pen, layout, caption, {
      inks: { strong: COLOURS.cocoa, soft: COLOURS.inkSoft, heart: COLOURS.cherry },
      inset: 28,
      wordmarkSize: 80,
      underWordmark: -12,
    });
  },
};

/** One cream panel behind all the photos, so the gingham frames them instead of striping them. */
function paintMat(pen: Pen, { photos, margin, width }: PrintLayout): void {
  const [first] = photos;
  const last = photos.at(-1);
  if (!first || !last) return;
  const mat = new Path2D();
  const top = first.y - MAT;
  const height = last.y + last.height + MAT - top;
  mat.roundRect(margin - MAT, top, width - 2 * (margin - MAT), height, 20);
  fillEdged(pen, mat);
}

/** Cream with a deeper rim, because cream alone would melt into the pale checks. */
function fillEdged(pen: Pen, shape: Path2D): void {
  pen.strokeStyle = COLOURS.butterDeep;
  pen.lineWidth = 5;
  pen.stroke(shape);
  pen.fillStyle = COLOURS.paper;
  pen.fill(shape);
}

/** Translucent warp and weft: where they cross the colour doubles, as in real gingham. */
function paintGingham(pen: Pen, { width, height }: PrintLayout): void {
  pen.fillStyle = COLOURS.paper;
  pen.fillRect(0, 0, width, height);
  isolated(pen, () => {
    pen.fillStyle = COLOURS.butter;
    pen.globalAlpha = 0.62;
    // Start half a check in, so both edges end on matching half stripes.
    for (let x = -CHECK / 2; x < width; x += CHECK * 2) pen.fillRect(x, 0, CHECK, height);
    for (let y = -CHECK / 2; y < height; y += CHECK * 2) pen.fillRect(0, y, width, CHECK);
  });
}

function paintLabel(pen: Pen, label: Rect): void {
  fillEdged(pen, scallopedPath(label));
  isolated(pen, () => {
    pen.strokeStyle = COLOURS.cherry;
    pen.lineWidth = 2.5;
    pen.lineCap = "round";
    pen.setLineDash([11, 10]);
    const inset = 12;
    pen.beginPath();
    pen.roundRect(
      label.x + inset,
      label.y + inset,
      label.width - 2 * inset,
      label.height - 2 * inset,
      10,
    );
    pen.stroke();
  });
}

/** A rectangle whose edge is a run of small bumps, evenly divided so the corners always match. */
function scallopedPath({ x, y, width, height }: Rect): Path2D {
  const path = new Path2D();
  path.rect(x, y, width, height);
  const across = Math.round(width / (SCALLOP * 2));
  const down = Math.round(height / (SCALLOP * 2));
  const bump = (centreX: number, centreY: number, radius: number) => {
    path.moveTo(centreX + radius, centreY);
    path.arc(centreX, centreY, radius, 0, Math.PI * 2);
  };
  for (let index = 0; index < across; index++) {
    const centreX = x + ((index + 0.5) * width) / across;
    bump(centreX, y, width / across / 2);
    bump(centreX, y + height, width / across / 2);
  }
  for (let index = 0; index < down; index++) {
    const centreY = y + ((index + 0.5) * height) / down;
    bump(x, centreY, height / down / 2);
    bump(x + width, centreY, height / down / 2);
  }
  return path;
}
