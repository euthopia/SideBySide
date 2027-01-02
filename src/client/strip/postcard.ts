import type { PostcardContent } from "../booth/contracts.ts";
import { createCanvas, isolated, type Pen, release } from "./canvas.ts";
import { fitParts, linkLine, wordmarkLine } from "./caption.ts";
import { PRINT_WIDTH } from "./geometry.ts";
import { drawLines, loadLettering, measureText } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { developRow } from "./photos.ts";

const PHOTO = { width: 600, height: 450, border: 14 } as const;
/** Dots for every unit here. */
const SHARPNESS = 2.5;
const SHARP_PHOTO = { width: PHOTO.width * SHARPNESS, height: PHOTO.height * SHARPNESS } as const;
const SIDE = 64;
const TOP = 250;
/** Each one starts before the last has ended, on the other side. */
const STEP = 340;
const FOOTER = 190;
const EDGE = { width: 24, stripe: 46 } as const;
/** Like photos dropped on a table, and the same every time. */
const TILTS = [-2.2, 1.8, -1.4, 2.4] as const;

/** One pose in several places, down a card with an airmail edge. */
export async function printPostcard(content: PostcardContent): Promise<HTMLCanvasElement> {
  const { rows, names } = content;
  const height = TOP + Math.max(rows.length - 1, 0) * STEP + PHOTO.height + FOOTER;
  const { canvas, pen } = createCanvas(PRINT_WIDTH * SHARPNESS, height * SHARPNESS);
  pen.scale(SHARPNESS, SHARPNESS);
  const [photos] = await Promise.all([
    Promise.all(rows.map((row, index) => developRow(row, SHARP_PHOTO, index, content))),
    loadLettering(),
  ]);
  pen.fillStyle = COLOURS.ivory;
  pen.fillRect(0, 0, PRINT_WIDTH, height);
  paintEdge(pen, height);
  paintTitle(pen);
  for (const [index, photo] of photos.entries()) {
    const isLeft = index % 2 === 0;
    const y = TOP + index * STEP;
    paintPhoto(pen, photo, {
      x: isLeft ? SIDE : PRINT_WIDTH - SIDE - PHOTO.width,
      y,
      tilt: TILTS[index % TILTS.length] ?? 0,
    });
    paintName(pen, names[index] ?? "", {
      // The middle of the empty side, clear of the photos above and below it.
      x: isLeft ? PRINT_WIDTH - (PRINT_WIDTH - SIDE - PHOTO.width) / 2 - 12 : 220,
      y: y + PHOTO.height / 2,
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

function paintPhoto(pen: Pen, photo: HTMLCanvasElement, { x, y, tilt }: Landing): void {
  const { width, height, border } = PHOTO;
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
        -width / 2 - border,
        -height / 2 - border,
        width + 2 * border,
        height + 2 * border,
      );
    });
    pen.drawImage(photo, -width / 2, -height / 2, width, height);
  });
}

function paintName(pen: Pen, name: string, { x, y }: { x: number; y: number }): void {
  if (!name) return;
  // A long name goes over two lines before it gets small.
  const words = name.split(" ");
  const half = Math.ceil(words.length / 2);
  const parts =
    name.length > 9 && words.length > 1
      ? [words.slice(0, half).join(" "), words.slice(half).join(" ")]
      : [name];
  const lines = parts.flatMap((part) =>
    fitParts([part], 68, 300, (text, size) => measureText(pen, text, "pop", size)),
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
