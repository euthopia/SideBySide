import { isolated, type Pen } from "../canvas.ts";
import { paintCentredFooter } from "../footer.ts";
import { type Point, type PrintLayout, rowsOf } from "../geometry.ts";
import type { PlacedLine } from "../lettering.ts";
import { smoothPath } from "../marks.ts";
import { COLOURS } from "../palette.ts";
import type { FramePainter } from "./painter.ts";
import { paintPaper } from "./paper.ts";

const THREAD_WIDTH = 6;

/** One loose red thread that crosses from side to side between the photos and ends as a heart. */
export const redThread: FramePainter = {
  paper: COLOURS.paper,
  seam: COLOURS.paper,
  accent: COLOURS.cherry,
  photoRadius: 0,

  paintGround(pen, layout) {
    paintPaper(pen, layout, COLOURS.paper, COLOURS.cocoa);
    isolated(pen, () => {
      pen.beginPath();
      pen.rect(0, 0, layout.width, layout.footer.y);
      pen.clip();
      paintThread(pen, threadPastPhotos(layout));
    });
  },

  paintFooter(pen, layout, caption) {
    const wordmark = paintCentredFooter(pen, layout, caption, {
      inks: { strong: COLOURS.ink, soft: COLOURS.inkSoft, heart: COLOURS.cherry },
      underWordmark: 26,
      drawHeart: false,
    });
    if (wordmark) paintThread(pen, threadThroughHeart(layout, wordmark));
  },
};

function paintThread(pen: Pen, points: readonly Point[]): void {
  const path = smoothPath(points);
  isolated(pen, () => {
    pen.lineCap = "round";
    pen.lineJoin = "round";
    pen.strokeStyle = COLOURS.cherry;
    pen.lineWidth = THREAD_WIDTH;
    pen.stroke(path);
    // The twist of the yarn: short, slightly lighter stitches along the middle.
    pen.strokeStyle = COLOURS.blushDeep;
    pen.globalAlpha = 0.55;
    pen.lineWidth = 1.4;
    pen.setLineDash([7, 9]);
    pen.stroke(path);
  });
}

/** The thread always leaves the last photo on the right, whatever the number of rows. */
const isOnRight = (row: number, rows: number): boolean => (rows - 1 - row) % 2 === 0;

/**
 * The stretch beside the last photo and into the footer. Both halves of the drawing include all of
 * it and are clipped where they meet, so the join has one tangent and cannot be seen.
 */
function descent({ width, margin, photos, footer }: PrintLayout): Point[] {
  const centre = width - margin / 2;
  const photoHeight = photos.at(-1)?.height ?? 0;
  return [
    { x: centre + 12, y: footer.y - photoHeight * 0.26 },
    { x: centre + 4, y: footer.y - photoHeight * 0.08 },
    { x: centre - 10, y: footer.y + 40 },
    { x: centre - 66, y: footer.y + 110 },
  ];
}

function threadPastPhotos(layout: PrintLayout): Point[] {
  const { width, margin, gap } = layout;
  const photos = rowsOf(layout);
  const points: Point[] = [];
  for (const [row, photo] of photos.entries()) {
    const right = isOnRight(row, photos.length);
    const outwards = right ? 1 : -1;
    const centre = right ? width - margin * 0.5 : margin * 0.5;
    const down = (fraction: number, sway: number): Point => ({
      x: centre + sway * outwards,
      y: photo.y + photo.height * fraction,
    });
    if (row === 0) points.push(...threadEntry(layout, right));
    points.push(down(0.1, 14), down(0.3, -12));
    if (row % 2 === 0) points.push(...curl({ x: centre, y: photo.y + photo.height * 0.52 }, right));
    if (row < photos.length - 1) {
      points.push(down(0.74, 12), down(0.92, 6));
      const gapY = photo.y + photo.height + gap / 2;
      const across = [0.02, 0.24, 0.5, 0.76, 0.98].map((fraction, index) => ({
        x: photo.x + photo.width * (right ? 1 - fraction : fraction),
        y: gapY + (index % 2 === 0 ? -6 : 7),
      }));
      points.push(...across);
    }
  }
  return [...points, ...descent(layout)];
}

function threadEntry({ width }: PrintLayout, right: boolean): Point[] {
  const fromEdge = (distance: number) => (right ? width - distance : distance);
  return [
    { x: fromEdge(430), y: -12 },
    { x: fromEdge(330), y: 34 },
    { x: fromEdge(190), y: 24 },
    { x: fromEdge(76), y: 50 },
  ];
}

/** One loose loop, small enough to stay inside the margin. */
function curl(centre: Point, right: boolean): Point[] {
  const turn = right ? 1 : -1;
  const radius = 20;
  const loop = Array.from({ length: 11 }, (_, step) => {
    const angle = -0.2 * Math.PI + (step / 10) * 2.4 * Math.PI;
    return {
      x: centre.x + turn * (radius * Math.cos(angle) - 4),
      y: centre.y + radius * 1.25 * Math.sin(angle) + step * 2.2,
    };
  });
  return loop;
}

const HEART_POINTS = 22;

/** In from the right, once round the heart, back under the wordmark and off the paper. */
function threadThroughHeart(layout: PrintLayout, { heart, left, baseline }: PlacedLine): Point[] {
  const arrival = descent(layout);
  if (!heart) return arrival;
  const scale = heart.size * 0.056;
  const centre = { x: heart.x + 18, y: heart.y - 8 };
  const loop = Array.from({ length: HEART_POINTS + 1 }, (_, step) =>
    onHeart(Math.PI * (1 + (2 * step) / HEART_POINTS), centre, scale),
  );
  const tip = { x: centre.x, y: centre.y + 17 * scale };
  const under = baseline + heart.size * 1.38;
  return [
    ...arrival,
    { x: tip.x + 130, y: tip.y + 18 },
    ...loop,
    { x: tip.x - 90, y: under - 2 },
    { x: left + 210, y: under + 4 },
    { x: left + 30, y: under - 6 },
    { x: layout.margin + 40, y: under + 14 },
    { x: layout.margin * 0.55, y: under + 76 },
    { x: layout.margin * 0.62, y: layout.height - 50 },
    { x: layout.margin * 0.3, y: layout.height + 12 },
  ];
}

/** The classic heart curve, which starts and ends at the tip when `angle` runs from pi to 3 pi. */
function onHeart(angle: number, centre: Point, scale: number): Point {
  const height =
    13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
  return { x: centre.x + 16 * Math.sin(angle) ** 3 * scale, y: centre.y - height * scale };
}
