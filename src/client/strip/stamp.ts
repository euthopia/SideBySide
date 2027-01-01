import { isolated, type Pen } from "./canvas.ts";
import type { Point } from "./geometry.ts";
import { drawLines } from "./lettering.ts";

export const STAMP_RADIUS = 68;
const GAP = 24;

/** Width to keep free of text beside a caption that may carry the stamp. */
export const stampRoom = (isStamped: boolean): number => (isStamped ? STAMP_RADIUS * 2 + GAP : 0);

const TILT = -0.16;

/** "Our first strip" as a small round ink stamp, tilted as if pressed by hand. */
export function paintFirstStripStamp(pen: Pen, centre: Point, colour: string): void {
  isolated(pen, () => {
    pen.translate(centre.x, centre.y);
    pen.rotate(TILT);
    pen.strokeStyle = colour;
    pen.lineWidth = 3.5;
    pen.stroke(ring(STAMP_RADIUS));
    pen.lineWidth = 1.5;
    pen.stroke(ring(STAMP_RADIUS - 8));
    const line = { font: "wordmark", size: 37, colour, leading: 30 } as const;
    const words = ["Our", "first", "strip"].map((text) => ({ ...line, text }));
    drawLines(pen, words, { x: 0, middle: 0, align: "centre" });
  });
}

function ring(radius: number): Path2D {
  const path = new Path2D();
  path.arc(0, 0, radius, 0, Math.PI * 2);
  return path;
}
