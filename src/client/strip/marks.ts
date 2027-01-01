import { HEART_BOX, HEART_OUTLINE, HEART_STROKES } from "../art/heart.ts";
import { isolated, type Pen } from "./canvas.ts";
import type { Point } from "./geometry.ts";

type HeartPlace = Point & { readonly size: number; readonly tilt?: number };

/** A two-stroke brush heart centred on a point. `size` is its width. */
export function paintHeart(pen: Pen, place: HeartPlace, colour: string, weight = 9): void {
  inHeartBox(pen, place, () => {
    pen.strokeStyle = colour;
    pen.lineWidth = weight;
    pen.lineCap = "round";
    for (const stroke of HEART_STROKES) pen.stroke(new Path2D(stroke));
  });
}

export function paintSolidHeart(pen: Pen, place: HeartPlace, colour: string): void {
  inHeartBox(pen, place, () => {
    pen.fillStyle = colour;
    pen.fill(new Path2D(HEART_OUTLINE));
  });
}

function inHeartBox(pen: Pen, { x, y, size, tilt = 0 }: HeartPlace, draw: () => void): void {
  isolated(pen, () => {
    pen.translate(x, y);
    pen.rotate(tilt);
    pen.scale(size / HEART_BOX.width, size / HEART_BOX.width);
    pen.translate(-HEART_BOX.width / 2, -HEART_BOX.height / 2);
    draw();
  });
}

/** A smooth line through every point (Catmull-Rom), for threads and hand-drawn rules. */
export function smoothPath(points: readonly Point[]): Path2D {
  const path = new Path2D();
  const at = (index: number): Point =>
    points[Math.min(Math.max(index, 0), points.length - 1)] ?? { x: 0, y: 0 };
  path.moveTo(at(0).x, at(0).y);
  for (let index = 0; index < points.length - 1; index++) {
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    path.bezierCurveTo(
      from.x + (to.x - before.x) / 6,
      from.y + (to.y - before.y) / 6,
      to.x - (after.x - from.x) / 6,
      to.y - (after.y - from.y) / 6,
      to.x,
      to.y,
    );
  }
  return path;
}
