import type { Body, Point } from "./body.ts";
import type { Mark } from "./mark.ts";

export type Advice =
  | "step-in"
  | "closer"
  | "further"
  | "up"
  | "down"
  | "to-middle"
  | "to-line"
  | "from-line"
  | "show-hand"
  | "hand-to-line"
  | "hand-up"
  | "hand-down"
  | "in-place";

/** Kind rather than exact: a photobooth picture is better relaxed than perfect. */
const TOLERANCE = { size: 0.28, across: 0.18, height: 0.09, hand: 0.14 } as const;
/** Someone in place may sway this much more before hearing about it. */
const SETTLED = 1.25;

/** The one thing that would help most: get in the picture, then distance, then position, then hands. */
export function adviseOn(body: Body | null, mark: Mark, isSettled: boolean): Advice {
  if (!body) return "step-in";
  const slack = isSettled ? SETTLED : 1;
  const { head, hand } = mark;

  const size = body.headHeight / head.height;
  if (size < 1 - TOLERANCE.size * slack) return "closer";
  if (size > 1 + TOLERANCE.size * slack) return "further";

  const below = body.eyes.y - head.y;
  if (Math.abs(below) > TOLERANCE.height * slack) return below > 0 ? "up" : "down";
  if (Math.abs(body.eyes.x - head.x) > TOLERANCE.across * slack) return sideways(body.eyes, mark);

  return hand ? adviseOnHand(body.hands, hand, TOLERANCE.hand * slack) : "in-place";
}

function sideways(eyes: Point, { place, aspect, head }: Mark): Advice {
  if (place === "whole") return "to-middle";
  const line = place === "left" ? aspect : 0;
  return Math.abs(line - eyes.x) > Math.abs(line - head.x) ? "to-line" : "from-line";
}

function adviseOnHand(hands: readonly Point[], target: Point, tolerance: number): Advice {
  const distanceTo = ({ x, y }: Point) => Math.hypot(x - target.x, y - target.y);
  const [nearest] = [...hands].sort((a, b) => distanceTo(a) - distanceTo(b));
  if (!nearest) return "show-hand";
  if (Math.abs(nearest.x - target.x) > tolerance) return "hand-to-line";
  if (Math.abs(nearest.y - target.y) > tolerance) {
    return nearest.y > target.y ? "hand-up" : "hand-down";
  }
  return "in-place";
}
