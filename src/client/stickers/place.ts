interface Place {
  readonly x: number;
  readonly y: number;
}

/** What the sticker lands on, in fractions of the picture. */
interface Landing {
  /** The part of the picture that is on screen. */
  readonly seen: { readonly top: number; readonly bottom: number };
  /** How many times taller than wide the picture is. */
  readonly ratio: number;
  /** As a part of the picture's width. */
  readonly size: number;
}

/** No sticker is taller than this, for its width. */
const TALLEST = 1.2;
/** Under here is the strip's own lettering. */
const PHOTOS_END = 0.8;
const MARGIN = 0.03;

const between = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Props land in the middle of what is on screen, and always whole. */
export function middleOf({ seen, ratio, size }: Landing): Place {
  const half = (size * TALLEST) / ratio / 2;
  return { x: 0.5, y: between((seen.top + seen.bottom) / 2, half, 1 - half) };
}

/** Pip and Fig stand in a lower corner, clear of the faces and the lettering. */
export function cornerOf({ seen, ratio, size }: Landing, side: "left" | "right"): Place {
  const half = (size * TALLEST) / ratio / 2;
  const ground = Math.min(seen.bottom, PHOTOS_END);
  const fromEdge = size / 2 + MARGIN;
  return {
    x: side === "left" ? fromEdge : 1 - fromEdge,
    y: between(ground - half, half, 1 - half),
  };
}
