import type { MonthContent } from "../booth/contracts.ts";
import { createCanvas, isolated } from "./canvas.ts";
import { linkLine, wordmarkLine } from "./caption.ts";
import { PRINT_WIDTH } from "./geometry.ts";
import { drawLines, loadLettering } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { developRow } from "./photos.ts";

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
  const { canvas, pen } = createCanvas(
    PRINT_WIDTH,
    TITLE_HEIGHT + lines * height + (lines - 1) * GAP + FOOTER_HEIGHT,
  );
  pen.fillStyle = COLOURS.ivory;
  pen.fillRect(0, 0, canvas.width, canvas.height);

  const [photos] = await Promise.all([
    Promise.all(
      rows.map((row, index) => developRow(row, { width, height }, index, { film: "original" })),
    ),
    loadLettering(),
  ]);
  for (const [index, photo] of photos.entries()) {
    const line = Math.floor(index / columns);
    // A short last line sits in the middle.
    const onThisLine = Math.min(columns, rows.length - line * columns);
    const indent = ((columns - onThisLine) * (width + GAP)) / 2;
    const x = MARGIN + indent + (index % columns) * (width + GAP);
    pen.drawImage(photo, x, TITLE_HEIGHT + line * (height + GAP), width, height);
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
      middle: canvas.height - FOOTER_HEIGHT / 2,
    });
  });
  return canvas;
}
