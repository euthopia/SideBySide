/**
 * A heart as two brush strokes that start at the dip and cross at the tip. One drawing for the
 * whole product: inline SVG on screen and Path2D in print.
 */
export const HEART_BOX = { width: 100, height: 92 } as const;
export const HEART_STROKES = [
  "M51 31 C44 9 13 4 8 30 C4 53 30 72 51.5 87.5",
  "M50 32 C57 8 89 6 92 31 C94 54 68 72 48 88.5",
] as const;
/** The same silhouette closed, for solid hearts. */
export const HEART_OUTLINE =
  "M50 30 C44 9 13 4 8 30 C4 53 29 71 50 89 C70 72 94 54 92 31 C89 6 57 8 50 30 Z";
