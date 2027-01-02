import { FRAME_ASPECT, HALF_ASPECT } from "@shared/booth/vocabulary.ts";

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

/** What a frame leaves round the photos. Every set of these must make four photos 1080 x 3240. */
export interface Proportions {
  readonly margin: number;
  readonly top: number;
  readonly gap: number;
  readonly footer: number;
}

const PLAIN: Proportions = { margin: 88, top: 72, gap: 36, footer: 348 };

/** Lays out a print with any number of photos: four make a strip, one makes a GIF card. */
export function printLayout(
  photoCount: number,
  { margin, top, gap, footer }: Proportions = PLAIN,
  aspect: number = FRAME_ASPECT,
): PrintLayout {
  const width = PRINT_WIDTH - 2 * margin;
  const height = width / aspect;
  const photos = Array.from({ length: photoCount }, (_, index) => ({
    x: margin,
    y: top + index * (height + gap),
    width,
    height,
  }));
  const footerTop = top + photoCount * height + (photoCount - 1) * gap;
  return {
    width: PRINT_WIDTH,
    height: footerTop + footer,
    photos,
    footer: { x: 0, y: footerTop, width: PRINT_WIDTH, height: footer },
    margin,
    gap,
    seamX: PRINT_WIDTH / 2,
  };
}

/** Photos two to a row, for six of them, for portraits, or for anywhere a long strip is too long. */
export function pairsLayout(
  photoCount: number,
  { margin, top, gap, footer }: Proportions = PLAIN,
  aspect: number = FRAME_ASPECT,
): PrintLayout {
  const width = (PRINT_WIDTH - 2 * margin - gap) / 2;
  const height = width / aspect;
  const rows = Math.ceil(photoCount / 2);
  const footerTop = top + rows * height + (rows - 1) * gap;
  return {
    width: PRINT_WIDTH,
    height: footerTop + footer,
    photos: Array.from({ length: photoCount }, (_, index) => ({
      // One left over stands in the middle of its row.
      x: isLeftOver(index, photoCount)
        ? (PRINT_WIDTH - width) / 2
        : margin + (index % 2) * (width + gap),
      y: top + Math.floor(index / 2) * (height + gap),
      width,
      height,
    })),
    footer: { x: 0, y: footerTop, width: PRINT_WIDTH, height: footer },
    margin,
    gap,
    seamX: PRINT_WIDTH / 2,
  };
}

const isLeftOver = (index: number, count: number): boolean =>
  count % 2 === 1 && index === count - 1;

/** One box round each row of photos, for decoration that runs beside or between rows. */
export function rowsOf({ photos, width, margin }: PrintLayout): Rect[] {
  return photos
    .filter(({ y }, index) => y !== photos[index - 1]?.y)
    .map(({ y, height }) => ({ x: margin, y, width: width - 2 * margin, height }));
}

/** Every strip, whatever it is printed on. */
export const STRIP_SIZE = { width: PRINT_WIDTH, height: PRINT_WIDTH * 3 } as const;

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
