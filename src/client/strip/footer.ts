import type { Pen } from "./canvas.ts";
import { type Caption, detailLines, type Inks, linkLine, wordmarkLine } from "./caption.ts";
import type { PrintLayout } from "./geometry.ts";
import { drawLines, type PlacedLine } from "./lettering.ts";
import { paintFirstStripStamp, STAMP_RADIUS, stampRoom } from "./stamp.ts";

/** Clear space at the top and bottom of every footer. */
export const FOOTER_EDGE = 30;
/** Clears the tail of the y. */
const UNDER_WORDMARK = 76;
const WORDMARK_SIZE = 98;
/** Smaller when it shares its line with the details. */
const SPLIT_WORDMARK_SIZE = 88;

interface FooterOptions {
  readonly inks: Inks;
  /** Space that decoration needs on every side. */
  readonly inset?: number;
  readonly wordmarkSize?: number;
  /** Room under the wordmark, for decoration that runs below it. */
  readonly underWordmark?: number;
  /** False when the frame draws the wordmark's heart itself. */
  readonly drawHeart?: boolean;
}

/** Everything on one axis. Returns where the wordmark went. */
export function paintCentredFooter(
  pen: Pen,
  layout: PrintLayout,
  caption: Caption,
  {
    inks,
    inset = 0,
    wordmarkSize = WORDMARK_SIZE,
    underWordmark = 0,
    drawHeart = true,
  }: FooterOptions,
): PlacedLine | undefined {
  const { footer, margin, seamX } = layout;
  const side = margin + inset;
  const stampSpace = stampRoom(caption.firstStrip);
  const middle = footer.y + footer.height / 2;
  const [first, ...others] = [
    ...detailLines(pen, caption, inks, footer.width - 2 * (side + stampSpace)),
    linkLine(inks.soft),
  ];
  const [wordmark] = drawLines(
    pen,
    [
      wordmarkLine(wordmarkSize, inks.strong, drawHeart ? inks.heart : null),
      ...(first ? [{ ...first, leading: UNDER_WORDMARK + underWordmark }] : []),
      ...others,
    ],
    { x: seamX, middle, align: "centre", maxHeight: footer.height - 2 * (FOOTER_EDGE + inset) },
  );
  if (caption.firstStrip) {
    const x = footer.width - side - STAMP_RADIUS;
    const y = footer.y + footer.height - FOOTER_EDGE - inset - STAMP_RADIUS;
    paintFirstStripStamp(pen, { x, y }, inks.heart);
  }
  return wordmark;
}

/** Wordmark on the left, details on the right, both aligned to the photo edges. */
export function paintSplitFooter(
  pen: Pen,
  layout: PrintLayout,
  caption: Caption,
  { inks }: FooterOptions,
): void {
  const { footer, margin } = layout;
  const middle = footer.y + footer.height / 2;
  const [wordmark] = drawLines(
    pen,
    [wordmarkLine(SPLIT_WORDMARK_SIZE, inks.strong, inks.heart), linkLine(inks.soft, 60)],
    { x: margin, middle, align: "left" },
  );
  const detailsLeft = (wordmark?.right ?? margin) + 36;
  const stampSpace = stampRoom(caption.firstStrip);
  const right = footer.width - margin;
  drawLines(pen, detailLines(pen, caption, inks, right - detailsLeft - stampSpace), {
    x: right,
    middle,
    align: "right",
  });
  if (caption.firstStrip) {
    paintFirstStripStamp(pen, { x: detailsLeft + STAMP_RADIUS, y: middle }, inks.heart);
  }
}
