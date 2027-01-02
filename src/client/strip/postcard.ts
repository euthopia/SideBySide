import type { PhotoShape } from "@shared/booth/vocabulary.ts";
import type { PostcardContent } from "../booth/contracts.ts";
import { createCanvas, isolated, type Pen, release } from "./canvas.ts";
import { fitParts, linkLine, wordmarkLine } from "./caption.ts";
import { PRINT_WIDTH } from "./geometry.ts";
import { drawLines, loadLettering, measureText } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { developRow } from "./photos.ts";

/** Each photo starts a step below the last, before that one has ended, on the other side. */
const PHOTO = {
  landscape: { width: 600, height: 450, step: 340 },
  portrait: { width: 450, height: 600, step: 400 },
} as const satisfies Record<PhotoShape, object>;
type Place = (typeof PHOTO)[PhotoShape];
const BORDER = 14;
/** Dots for every unit here. */
const SHARPNESS = 2.5;
const SIDE = 64;
const TOP = 250;
const FOOTER = 190;
const EDGE = { width: 24, stripe: 46 } as const;
/** Like photos dropped on a table, and the same every time. */
const TILTS = [-2.2, 1.8, -1.4, 2.4] as const;

/** One pose in several places, down a card with an airmail edge. */
export async function printPostcard(content: PostcardContent): Promise<HTMLCanvasElement> {
  const { rows, names, shape = "landscape" } = content;
  const place = PHOTO[shape];
  const size = { width: place.width * SHARPNESS, height: place.height * SHARPNESS };
  const height = TOP + Math.max(rows.length - 1, 0) * place.step + place.height + FOOTER;
  const { canvas, pen } = createCanvas(PRINT_WIDTH * SHARPNESS, height * SHARPNESS);
  pen.scale(SHARPNESS, SHARPNESS);
  const [photos] = await Promise.all([
    Promise.all(rows.map((row, index) => developRow(row, size, index, content))),
    loadLettering(),
  ]);
  pen.fillStyle = COLOURS.ivory;
  pen.fillRect(0, 0, PRINT_WIDTH, height);
  paintEdge(pen, height);
  paintTitle(pen);
  for (const [index, photo] of photos.entries()) {
    const isLeft = index % 2 === 0;
    const y = TOP + index * place.step;
    paintPhoto(pen, photo, place, {
      x: isLeft ? SIDE : PRINT_WIDTH - SIDE - place.width,
      y,
      tilt: TILTS[index % TILTS.length] ?? 0,
    });
    // The middle of the empty side, clear of the photos above and below it.
    const empty = PRINT_WIDTH - SIDE - place.width;
    const middle = empty / 2 + 12;
    paintName(pen, names[index] ?? "", empty - 116, {
      x: isLeft ? PRINT_WIDTH - middle : middle,
      y: y + place.height / 2,
    });
  }
  drawLines(pen, [wordmarkLine(72, COLOURS.ink, COLOURS.cherry), linkLine(COLOURS.inkSoft, 50)], {
    x: PRINT_WIDTH / 2,
    middle: height - FOOTER / 2 + 4,
    align: "centre",
  });
  release(...photos);
  return canvas;
}

function paintEdge(pen: Pen, height: number): void {
  isolated(pen, () => {
    pen.beginPath();
    pen.rect(0, 0, PRINT_WIDTH, height);
    pen.rect(EDGE.width, EDGE.width, PRINT_WIDTH - 2 * EDGE.width, height - 2 * EDGE.width);
    pen.clip("evenodd");
    const colours = [COLOURS.cherry, COLOURS.ivory, COLOURS.airmail, COLOURS.ivory];
    for (let at = -height, index = 0; at < PRINT_WIDTH; at += EDGE.stripe, index++) {
      pen.fillStyle = colours[index % colours.length] ?? COLOURS.ivory;
      pen.beginPath();
      pen.moveTo(at, height);
      pen.lineTo(at + EDGE.stripe, height);
      pen.lineTo(at + EDGE.stripe + height, 0);
      pen.lineTo(at + height, 0);
      pen.fill();
    }
  });
}

function paintTitle(pen: Pen): void {
  const size = 92;
  drawLines(
    pen,
    [{ text: "Same me, new place", font: "pop", size, colour: COLOURS.cherry, leading: size }],
    { x: PRINT_WIDTH / 2, middle: TOP / 2 + 16, align: "centre" },
  );
}

interface Landing {
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
}

function paintPhoto(
  pen: Pen,
  photo: HTMLCanvasElement,
  { width, height }: Place,
  { x, y, tilt }: Landing,
): void {
  isolated(pen, () => {
    pen.translate(x + width / 2, y + height / 2);
    pen.rotate((tilt * Math.PI) / 180);
    isolated(pen, () => {
      pen.shadowColor = "rgb(60 20 10 / 0.35)";
      // Shadows are measured in dots, whatever the pen is scaled to.
      pen.shadowBlur = 26 * SHARPNESS;
      pen.shadowOffsetY = 10 * SHARPNESS;
      pen.fillStyle = COLOURS.paper;
      pen.fillRect(
        -width / 2 - BORDER,
        -height / 2 - BORDER,
        width + 2 * BORDER,
        height + 2 * BORDER,
      );
    });
    pen.drawImage(photo, -width / 2, -height / 2, width, height);
  });
}

function paintName(
  pen: Pen,
  name: string,
  widest: number,
  { x, y }: { x: number; y: number },
): void {
  if (!name) return;
  // A long name goes over two lines before it gets small.
  const words = name.split(" ");
  const half = Math.ceil(words.length / 2);
  const parts =
    name.length > 9 && words.length > 1
      ? [words.slice(0, half).join(" "), words.slice(half).join(" ")]
      : [name];
  const lines = parts.flatMap((part) =>
    fitParts([part], 68, widest, (text, size) => measureText(pen, text, "pop", size)),
  );
  const size = Math.min(...lines.map((line) => line.size));
  drawLines(
    pen,
    lines.map(({ text }) => ({
      text,
      size,
      font: "pop",
      colour: COLOURS.ink,
      leading: size * 1.05,
    })),
    { x, middle: y, align: "centre" },
  );
}
