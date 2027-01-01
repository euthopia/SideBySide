import { seamPoseOf } from "@shared/booth/prompts.ts";
import { GUIDE_BOX, HEAD, POSE_DRAWINGS } from "../art/index.ts";
import type { Point } from "./body.ts";

/** Which part of the picture this camera fills. */
export type Place = "left" | "right" | "whole";

/** Where to be for a photo, in the units of `Point`. */
export interface Mark {
  readonly place: Place;
  /** Width over height of the picture the mark lies in. */
  readonly aspect: number;
  readonly head: Point & { readonly height: number; readonly tilt: number };
  /** Where a hand meets the partner's. Null for poses that need none. */
  readonly hand: Point | null;
}

const aspectOf = (place: Place): number =>
  (place === "whole" ? GUIDE_BOX.width : GUIDE_BOX.seamX) / GUIDE_BOX.height;

const EYE_LEVEL = 0.38;
const HEAD_HEIGHT = (2 * HEAD.ry) / GUIDE_BOX.height;

/**
 * Both people get mirrored marks at one height and one size. So each phone only looks at its own
 * camera, and two people who each find their mark also match each other.
 */
export function markFor(promptId: string, place: Place): Mark {
  const aspect = aspectOf(place);
  const pose = place === "whole" ? null : seamPoseOf(promptId);
  if (!pose) {
    const head = { x: aspect / 2, y: EYE_LEVEL, height: HEAD_HEIGHT, tilt: 0 };
    return { place, aspect, head, hand: null };
  }
  const { head, reach } = POSE_DRAWINGS[pose];
  const isRight = place === "right";
  const onThisSide = ({ x, y }: Point): Point => ({
    x: isRight ? aspect - x / GUIDE_BOX.height : x / GUIDE_BOX.height,
    y: y / GUIDE_BOX.height,
  });
  return {
    place,
    aspect,
    head: { ...onThisSide(head), height: HEAD_HEIGHT, tilt: isRight ? -head.tilt : head.tilt },
    hand: reach ? onThisSide(reach) : null,
  };
}
