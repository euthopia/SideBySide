import { FRAME_ASPECT, HALF_ASPECT, SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect extends Point {
  readonly width: number;
  readonly height: number;
}

/** Where everything sits on one print. Decoration may use all of it except the photos. */
export interface PrintLayout {
  readonly width: number;
  readonly height: number;
  readonly photos: readonly Rect[];
  readonly footer: Rect;
  /** Space to the left and right of the photos. */
  readonly margin: number;
  /** Space between two photos. */
  readonly gap: number;
  /** The x where the two halves meet. */
  readonly seamX: number;
}

export const PRINT_WIDTH = 1080;
const MARGIN = 88;
const TOP = 72;
const GAP = 36;
const FOOTER_HEIGHT = 348;
const PHOTO_WIDTH = PRINT_WIDTH - 2 * MARGIN;
const PHOTO_HEIGHT = PHOTO_WIDTH / FRAME_ASPECT;

/** Lays out a print with any number of photos: four make a strip, one makes a GIF card. */
export function printLayout(photoCount: number): PrintLayout {
  const photos = Array.from({ length: photoCount }, (_, index) => ({
    x: MARGIN,
    y: TOP + index * (PHOTO_HEIGHT + GAP),
    width: PHOTO_WIDTH,
    height: PHOTO_HEIGHT,
  }));
  const footerTop = TOP + photoCount * PHOTO_HEIGHT + (photoCount - 1) * GAP;
  return {
    width: PRINT_WIDTH,
    height: footerTop + FOOTER_HEIGHT,
    photos,
    footer: { x: 0, y: footerTop, width: PRINT_WIDTH, height: FOOTER_HEIGHT },
    margin: MARGIN,
    gap: GAP,
    seamX: PRINT_WIDTH / 2,
  };
}

/** 1080 x 3240. */
export const STRIP_LAYOUT = printLayout(SHOTS_PER_STRIP);

/** The largest centred part of a source with the wanted aspect ratio. */
export function centreCrop(source: { width: number; height: number }, aspect: number): Rect {
  const width = Math.min(source.width, source.height * aspect);
  const height = width / aspect;
  return { x: (source.width - width) / 2, y: (source.height - height) / 2, width, height };
}

/** Splits a full frame at the seam. The halves share an edge, with no gap and no overlap. */
export function splitAtSeam(frame: Rect): { left: Rect; right: Rect } {
  const width = frame.height * HALF_ASPECT;
  return {
    left: { ...frame, width },
    right: { ...frame, x: frame.x + width, width },
  };
}
