/**
 * Positions in a frame as it is previewed, measured in frame heights from the top left. One unit
 * for both directions, so a distance means the same sideways as it does up and down.
 */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** What the coach knows about someone: where they are in the picture, and nothing about who. */
export interface Body {
  /** Midway between the eyes. */
  readonly eyes: Point;
  /** Crown to chin. */
  readonly headHeight: number;
  /** Fingertips that can be seen. */
  readonly hands: readonly Point[];
}

interface Landmark {
  readonly x: number;
  readonly y: number;
  readonly visibility?: number;
}

/** Places in the 33-point BlazePose body. */
const LANDMARK = { eyes: [2, 5], mouth: [9, 10], fingertips: [19, 20] } as const;
/** Eyes sit halfway down a head and the mouth a little under a third of a head below them. */
const EYES_TO_MOUTH = 0.31;
const SEEN = 0.5;

/** Landmarks arrive as fractions of each side; `aspect` is the width of the frame over its height. */
export function bodyFrom(landmarks: readonly Landmark[], aspect: number): Body | null {
  const seen = (indexes: readonly number[]): Point[] =>
    indexes.flatMap((index) => {
      const mark = landmarks[index];
      return mark && (mark.visibility ?? 0) >= SEEN ? [{ x: mark.x * aspect, y: mark.y }] : [];
    });
  const eyes = middleOf(seen(LANDMARK.eyes));
  const mouth = middleOf(seen(LANDMARK.mouth));
  if (!eyes || !mouth) return null;

  return {
    eyes,
    headHeight: Math.hypot(mouth.x - eyes.x, mouth.y - eyes.y) / EYES_TO_MOUTH,
    hands: seen(LANDMARK.fingertips).filter(
      ({ x, y }) => x >= 0 && x <= aspect && y >= 0 && y <= 1,
    ),
  };
}

function middleOf(points: readonly Point[]): Point | null {
  if (points.length === 0) return null;
  const total = points.reduce((sum, { x, y }) => ({ x: sum.x + x, y: sum.y + y }));
  return { x: total.x / points.length, y: total.y / points.length };
}
