import type { PrintLayout } from "./geometry.ts";

/** iPhones refuse a canvas of more than 4096 x 4096 dots, and draw nothing at all on it. */
export const MOST_DOTS = 16_000_000;

/** Dots for every unit of a layout. The widest print is four times as sharp as a phone's screen. */
const WANTED = {
  /** One photo across. */
  single: 2,
  /** Two photos across, so each is half as wide and needs more. */
  pairs: 3,
} as const;

/** Enough to choose a paper by, and quick enough to follow a finger. */
export const DRAFT_SCALE = 1;

/** As sharp as it should be, or as sharp as every phone can draw it. */
export function sharpestScale(
  { width, height, photos }: Pick<PrintLayout, "width" | "height" | "photos">,
  copies = 1,
): number {
  const isPairs = photos[1] !== undefined && photos[1].y === photos[0]?.y;
  const possible = Math.sqrt(MOST_DOTS / (width * copies * height));
  return Math.min(isPairs ? WANTED.pairs : WANTED.single, possible);
}
