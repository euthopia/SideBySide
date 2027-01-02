import "@fontsource/reenie-beanie/400.css";
import {
  COLOURS,
  createCanvas,
  drawLines,
  isolated,
  loadLettering,
  measureText,
  type Pen,
  type TextLine,
  wordmarkLine,
} from "../strip/index.ts";
import { type Page, wrapWords } from "./plan.ts";

/** The drawing of a book. Everything is in millimetres on the page, whatever its size in pixels. */

export interface Paper {
  readonly width: number;
  readonly height: number;
}

export interface PrintedGift {
  readonly strip: Blob;
  readonly from: string;
  readonly wish: string;
}

export const COVERS = {
  cherry: { ground: COLOURS.cherry, title: COLOURS.paper, soft: COLOURS.blush },
  butter: { ground: "#ffdc7c", title: COLOURS.cherry, soft: COLOURS.ink },
  sky: { ground: "#c3e0fa", title: COLOURS.cherry, soft: COLOURS.ink },
} as const;
export type CoverColour = keyof typeof COVERS;

/** 300 dots to the inch, which is what a print shop asks for. */
const PX_PER_MM = 300 / 25.4;
const MARGIN = 14;
/** Nothing pinned up by hand hangs perfectly straight. The same every time for the same place. */
const TILTS = [-0.9, 0.7, -0.4, 1, -0.7, 0.5, -1, 0.8] as const;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

async function onPaper(
  { width, height }: Paper,
  ground: string,
  draw: (pen: Pen) => Promise<void>,
): Promise<HTMLCanvasElement> {
  await loadLettering(["wordmark", "pop", "plain", "hand"]);
  const { canvas, pen } = createCanvas(width * PX_PER_MM, height * PX_PER_MM);
  pen.fillStyle = ground;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.scale(PX_PER_MM, PX_PER_MM);
  await draw(pen);
  return canvas;
}

interface CoverWords {
  readonly title: string;
  /** Such as the day and how many came. */
  readonly facts: readonly string[];
}

/** The name as large as the paper allows, and the strips coming up from below to meet it. */
export const drawCover = (
  paper: Paper,
  colour: CoverColour,
  { title, facts }: CoverWords,
  front: readonly Blob[],
): Promise<HTMLCanvasElement> => {
  const inks = COVERS[colour];
  return onPaper(paper, inks.ground, async (pen) => {
    const width = paper.width - 2 * MARGIN;
    const lines = largestTitle(pen, title, { width, height: paper.height * 0.34 });
    const bottom = drawDown(pen, lines, inks.title, { x: MARGIN, y: MARGIN + 2 });
    const plain = { font: "plain", size: 5, colour: inks.soft, leading: 7.5 } as const;
    drawDown(
      pen,
      facts.map((text) => ({ ...plain, text })),
      inks.soft,
      {
        x: MARGIN,
        y: bottom + 7,
      },
    );
    const top = bottom + 7 + facts.length * 7.5 + 10;
    await pinFan(pen, paper, top, front);
  });
};

/** As big as it can be with whole words, and never smaller than its longest word demands. */
function largestTitle(pen: Pen, title: string, room: Omit<Box, "x" | "y">): TextLine[] {
  const line = (text: string, size: number): TextLine => ({
    text,
    font: "pop",
    size,
    colour: "",
    leading: size * 0.98,
  });
  for (let size = 46; size > 12; size -= 1) {
    const measure = (text: string) => measureText(pen, text, "pop", size);
    const isWhole = title.split(/\s+/).every((word) => measure(word) <= room.width);
    const lines = wrapWords(title, room.width, measure);
    if (isWhole && lines.length * size * 0.98 <= room.height) {
      return lines.map((text) => line(text, size));
    }
  }
  return wrapWords(title, room.width, (text) => measureText(pen, text, "pop", 12)).map((text) =>
    line(text, 12),
  );
}

/** Draws from the top down, and says where it ended. */
function drawDown(
  pen: Pen,
  lines: readonly TextLine[],
  colour: string,
  { x, y }: { readonly x: number; readonly y: number },
): number {
  const height = lines.reduce((sum, { leading }) => sum + leading, 0);
  drawLines(
    pen,
    lines.map((line) => ({ ...line, colour })),
    { x, middle: y + height / 2, align: "left" },
  );
  return y + height;
}

const FAN = [
  { at: 0.25, drop: 0.16, tilt: -9 },
  { at: 0.77, drop: 0.1, tilt: 8 },
  { at: 0.5, drop: 0, tilt: -1.5 },
] as const;

/** They run off the bottom, so the page looks full of them. */
async function pinFan(pen: Pen, paper: Paper, top: number, strips: readonly Blob[]): Promise<void> {
  // The last place is the one in front, so one strip alone gets that.
  const places = FAN.slice(-strips.length);
  const width = paper.width * (strips.length === 1 ? 0.5 : 0.36);
  for (const [index, strip] of strips.entries()) {
    const place = places[index];
    if (!place) continue;
    const y = top + (paper.height - top) * place.drop;
    const x = paper.width * place.at - width / 2;
    await pin(pen, strip, { x, y, width, height: Number.POSITIVE_INFINITY }, place.tilt);
  }
}

export const drawPage = (
  paper: Paper,
  { kind, items }: Page<PrintedGift>,
): Promise<HTMLCanvasElement> =>
  onPaper(paper, COLOURS.ivory, async (pen) => {
    const [only] = items;
    if (kind === "wall") await drawWall(pen, paper, items);
    else if (items.length === 1 && only) await drawAlone(pen, paper, only);
    else await drawWishes(pen, paper, items);
    drawLines(pen, [wordmarkLine(5, COLOURS.inkSoft, COLOURS.cherry)], {
      x: paper.width / 2,
      middle: paper.height - 8,
      align: "centre",
    });
  });

/** One strip as tall as the page, and the words as large as they like beside it. */
async function drawAlone(pen: Pen, paper: Paper, gift: PrintedGift): Promise<void> {
  const width = (paper.width - 3 * MARGIN) / 2;
  const height = paper.height - 2 * MARGIN - 10;
  const placed = await pin(pen, gift.strip, { x: MARGIN, y: MARGIN, width, height }, -0.9);
  drawWords(pen, gift, {
    x: MARGIN + width + MARGIN,
    y: MARGIN,
    width,
    height: placed,
    size: 13,
    isCentred: true,
  });
}

const WISH_GAP = 9;
/** Up and down a little, so three in a row are not three in a table. */
const STAGGER = [0, 9, 3] as const;

async function drawWishes(pen: Pen, paper: Paper, gifts: readonly PrintedGift[]): Promise<void> {
  const columns = gifts.length;
  const width = (paper.width - 2 * MARGIN - (columns - 1) * WISH_GAP) / columns;
  const tallest = paper.height * 0.57;
  for (const [index, gift] of gifts.entries()) {
    const x = MARGIN + index * (width + WISH_GAP);
    const y = MARGIN + (STAGGER[index] ?? 0);
    const height = await pin(pen, gift.strip, { x, y, width, height: tallest }, TILTS[index] ?? 0);
    const top = y + height + 7;
    drawWords(pen, gift, { x, y: top, width, height: paper.height - 16 - top, size: 8.5 });
  }
}

const WALL = { columns: 4, gap: 7, name: 9 } as const;

async function drawWall(pen: Pen, paper: Paper, gifts: readonly PrintedGift[]): Promise<void> {
  const { columns, gap, name } = WALL;
  const rows = Math.ceil(gifts.length / columns);
  // A last page with only a few on it shows them larger, and not a corner of an empty wall.
  const across = rows === 1 ? Math.max(gifts.length, 2) : columns;
  const width = (paper.width - 2 * MARGIN - (across - 1) * gap) / across;
  const height = (paper.height - 2 * MARGIN - 4) / rows - name;
  for (const [index, { strip, from }] of gifts.entries()) {
    const line = Math.floor(index / across);
    const onThisLine = Math.min(across, gifts.length - line * across);
    const indent = ((across - onThisLine) * (width + gap)) / 2;
    const x = MARGIN + indent + (index % across) * (width + gap);
    const y = MARGIN - 2 + line * (height + name);
    const hung = await pin(pen, strip, { x, y, width, height }, TILTS[index] ?? 0);
    drawName(pen, from, { x: x + width / 2, y: y + hung + 4.5, width, size: 4.5 });
  }
}

/** Hangs a strip by its top, as large as the box allows, and says how far down it reaches. */
async function pin(pen: Pen, strip: Blob, box: Box, tilt: number): Promise<number> {
  const bitmap = await createImageBitmap(strip);
  const scale = Math.min(box.width / bitmap.width, box.height / bitmap.height);
  const [width, height] = [bitmap.width * scale, bitmap.height * scale];
  isolated(pen, () => {
    pen.translate(box.x + box.width / 2, box.y);
    pen.rotate((tilt * Math.PI) / 180);
    isolated(pen, () => {
      // Shadows are measured in pixels, whatever the pen is scaled to.
      pen.shadowColor = "rgb(60 20 10 / 0.32)";
      pen.shadowBlur = 2.4 * PX_PER_MM;
      pen.shadowOffsetY = 0.9 * PX_PER_MM;
      pen.fillStyle = COLOURS.paper;
      pen.fillRect(-width / 2, 0, width, height);
    });
    pen.drawImage(bitmap, -width / 2, 0, width, height);
  });
  bitmap.close();
  return height;
}

interface WordsPlace extends Box {
  /** How large the writing would like to be. */
  readonly size: number;
  /** In the middle of its height, and not at the top of it. */
  readonly isCentred?: boolean;
}

/** This handwriting is small for its size. Characters that fill their square need more air. */
const lineOf = (wish: string): number => (/[\u2e80-\uffef]/.test(wish) ? 1.15 : 0.92);

/** A wish in handwriting with its name under it, smaller only when it would not fit. */
function drawWords(pen: Pen, { wish, from }: PrintedGift, place: WordsPlace): void {
  const nameHeight = from ? place.size * 1.1 : 0;
  const linesAt = (size: number) =>
    wrapWords(wish, place.width, (text) => measureText(pen, text, "hand", size));
  const line = lineOf(wish);
  let { size } = place;
  while (size > 4 && linesAt(size).length * size * line > place.height - nameHeight) size -= 0.25;
  const lines = linesAt(size);
  const height = lines.length * size * line;
  const top = place.isCentred ? place.y + (place.height - height - nameHeight) / 2 : place.y;
  const middle = place.x + place.width / 2;
  for (const [index, text] of lines.entries()) {
    drawLines(pen, [{ text, font: "hand", size, colour: COLOURS.ink, leading: size * line }], {
      x: middle,
      middle: top + (index + 0.5) * size * line,
      align: "centre",
    });
  }
  drawName(pen, from, {
    x: middle,
    y: top + height + nameHeight * 0.55,
    width: place.width,
    size: place.size * 0.62,
  });
}

interface NamePlace {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly size: number;
}

function drawName(pen: Pen, name: string, { x, y, width, size }: NamePlace): void {
  if (!name) return;
  const fitted = size * Math.min(1, width / measureText(pen, name, "pop", size));
  drawLines(
    pen,
    [{ text: name, font: "pop", size: fitted, colour: COLOURS.cherry, leading: fitted }],
    { x, middle: y, align: "centre" },
  );
}
