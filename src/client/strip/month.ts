import type { MonthContent } from "../booth/contracts.ts";
import { createCanvas, isolated, release } from "./canvas.ts";
import { linkLine, wordmarkLine } from "./caption.ts";
import { PRINT_WIDTH } from "./geometry.ts";
import { drawLines, loadLettering } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { developRow } from "./photos.ts";
import { MOST_DOTS } from "./scale.ts";

/** Dots for every unit, where there is room for them. */
const MOST_SHARP = 2.5;
const MARGIN = 72;
const GAP = 18;
const TITLE_HEIGHT = 250;
const FOOTER_HEIGHT = 230;

/** Big pictures for a few days, and never more than seven rows for a full month. */
export const columnsFor = (days: number): number =>
  days <= 4 ? 2 : days <= 12 ? 3 : days <= 20 ? 4 : 5;

/** Every finished day of one month on one sheet, in the order they happened. */
export async function printMonth({ title, rows }: MonthContent): Promise<HTMLCanvasElement> {
  const columns = columnsFor(rows.length);
  const width = (PRINT_WIDTH - 2 * MARGIN - (columns - 1) * GAP) / columns;
  const height = (width * 3) / 4;
  const lines = Math.ceil(rows.length / columns);
  const whole = TITLE_HEIGHT + lines * height + (lines - 1) * GAP + FOOTER_HEIGHT;
  const scale = Math.min(MOST_SHARP, Math.sqrt(MOST_DOTS / (PRINT_WIDTH * whole)));
  const { canvas, pen } = createCanvas(PRINT_WIDTH * scale, whole * scale);
  pen.scale(scale, scale);
  pen.fillStyle = COLOURS.ivory;
  pen.fillRect(0, 0, PRINT_WIDTH, whole);

  await loadLettering();
  const size = { width: width * scale, height: height * scale };
  // One after another, because a month of them at once is more than a phone can hold.
  for (const [index, row] of rows.entries()) {
    const photo = await developRow(row, size, index, { film: "original" });
    const line = Math.floor(index / columns);
    // A short last line sits in the middle.
    const onThisLine = Math.min(columns, rows.length - line * columns);
    const indent = ((columns - onThisLine) * (width + GAP)) / 2;
    const x = MARGIN + indent + (index % columns) * (width + GAP);
    pen.drawImage(photo, x, TITLE_HEIGHT + line * (height + GAP), width, height);
    release(photo);
  }
  isolated(pen, () => {
    const centre = { x: PRINT_WIDTH / 2, align: "centre" } as const;
    drawLines(
      pen,
      [{ text: title, font: "wordmark", size: 112, colour: COLOURS.cherry, leading: 112 }],
      { ...centre, middle: TITLE_HEIGHT / 2 + 8 },
    );
    drawLines(pen, [wordmarkLine(72, COLOURS.ink, COLOURS.cherry), linkLine(COLOURS.inkSoft, 52)], {
      ...centre,
      middle: whole - FOOTER_HEIGHT / 2,
    });
  });
  return canvas;
}
