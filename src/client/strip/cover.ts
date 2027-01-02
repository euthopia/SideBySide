import type { CoverContent } from "../booth/contracts.ts";
import { type Canvas, createCanvas, isolated, type Pen, release } from "./canvas.ts";
import { fitParts, linkLine, wordmarkLine } from "./caption.ts";
import { PRINT_WIDTH } from "./geometry.ts";
import { drawLines, loadLettering, measureText } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { developRow } from "./photos.ts";

const WIDTH = PRINT_WIDTH;
const HEIGHT = 1440;
/** Dots for every unit here. */
const SHARPNESS = 2;
const MARGIN = 60;
const MIDDLE = WIDTH / 2;
const TITLE = { size: 190, middle: 148 } as const;
/** The other photos, along the bottom. */
const INSIDE = { top: 1050, gap: 20, border: 8 } as const;
const FOOTER_MIDDLE = 1368;

/** The front of a magazine about one person, with the other photos inside it. */
export async function printCover(content: CoverContent): Promise<HTMLCanvasElement> {
  const { canvas, pen } = createCanvas(WIDTH * SHARPNESS, HEIGHT * SHARPNESS);
  pen.scale(SHARPNESS, SHARPNESS);
  const { rows } = content;
  const front = rows[content.front] ?? rows[0];
  if (!front) return canvas;
  const inside = rows
    .map((row, index) => ({ row, index, word: content.words[index] }))
    .filter(({ row }) => row !== front);
  const places = placesFor(inside.length);

  const [big, ...small] = await Promise.all([
    developRow(front, sharp({ width: (HEIGHT * 4) / 3, height: HEIGHT }), content.front, content),
    ...inside.map(({ row, index }, at) =>
      developRow(row, sharp(places[at] ?? { width: 1, height: 1 }), index, content),
    ),
    loadLettering(),
  ]).then((done) => done.filter((photo) => photo instanceof HTMLCanvasElement));
  const across = (HEIGHT * 4) / 3;
  if (big) pen.drawImage(big, (WIDTH - across) / 2, 0, across, HEIGHT);
  shade(pen);
  paintTitle(pen, content);
  for (const [at, photo] of small.entries()) {
    const place = places[at];
    if (place) paintInside(pen, photo, place, inside[at]?.word);
  }
  paintFooter(pen, content);
  if (big) release(big, ...small);
  return canvas;
}

const sharp = ({ width, height }: { readonly width: number; readonly height: number }) => ({
  width: width * SHARPNESS,
  height: height * SHARPNESS,
});

function placesFor(count: number) {
  // Three fill the width. Five are smaller, and still on one line.
  const width = (WIDTH - 2 * MARGIN - (count - 1) * INSIDE.gap) / count;
  const height = (width * 3) / 4;
  return Array.from({ length: count }, (_, index) => ({
    x: MARGIN + index * (width + INSIDE.gap),
    y: INSIDE.top + (225 - height),
    width,
    height,
  }));
}

/** Dark enough at both ends to read on, and clear in the middle, where the face is. */
function shade(pen: Canvas["pen"]): void {
  const ends = pen.createLinearGradient(0, 0, 0, HEIGHT);
  ends.addColorStop(0, "rgb(40 4 12 / 0.55)");
  ends.addColorStop(0.24, "rgb(40 4 12 / 0)");
  ends.addColorStop(0.58, "rgb(40 4 12 / 0)");
  ends.addColorStop(0.8, "rgb(40 4 12 / 0.6)");
  ends.addColorStop(1, "rgb(40 4 12 / 0.88)");
  pen.fillStyle = ends;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
}

function paintTitle(pen: Pen, { title }: CoverContent): void {
  const [fitted] = fitParts([title], TITLE.size, WIDTH - 2 * MARGIN, (text, size) =>
    measureText(pen, text, "pop", size),
  );
  if (!fitted) return;
  drawLines(pen, [{ ...fitted, font: "pop", colour: COLOURS.paper, leading: fitted.size }], {
    x: MIDDLE,
    middle: TITLE.middle,
    align: "centre",
  });
}

type Place = ReturnType<typeof placesFor>[number];

function paintInside(
  pen: Pen,
  photo: HTMLCanvasElement,
  { x, y, width, height }: Place,
  word: string | undefined,
): void {
  const { border } = INSIDE;
  pen.fillStyle = COLOURS.paper;
  pen.fillRect(x - border, y - border, width + 2 * border, height + 2 * border);
  pen.drawImage(photo, x, y, width, height);
  if (!word) return;
  const size = Math.min(54, width * 0.18);
  drawLines(pen, [{ text: word, font: "pop", size, colour: COLOURS.paper, leading: size }], {
    x,
    middle: y - border - size * 0.55,
    align: "left",
  });
}

function paintFooter(pen: Pen, { places, date }: CoverContent): void {
  const facts = [...places, date].filter((fact) => fact !== null).join(", ");
  isolated(pen, () => {
    drawLines(pen, [wordmarkLine(64, COLOURS.paper, COLOURS.blush)], {
      x: MARGIN,
      middle: FOOTER_MIDDLE,
      align: "left",
    });
    const plain = { font: "plain", size: 28, colour: COLOURS.paper, leading: 28 } as const;
    drawLines(pen, [...(facts ? [{ ...plain, text: facts }] : []), linkLine(COLOURS.blush, 40)], {
      x: WIDTH - MARGIN,
      middle: FOOTER_MIDDLE,
      align: "right",
    });
  });
}
