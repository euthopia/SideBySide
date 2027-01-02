import type { StripContent } from "../../booth/contracts.ts";
import { type Canvas, createCanvas, isolated, type Pen } from "../canvas.ts";
import { linkLine, wordmarkLine } from "../caption.ts";
import { type Rect, splitAtSeam } from "../geometry.ts";
import { drawLines, measureText, type TextLine } from "../lettering.ts";
import { COLOURS } from "../palette.ts";
import { SCREEN } from "./screen.ts";
import type { Scene } from "./timeline.ts";

const MIDDLE = SCREEN.width / 2;

/** Where the joined photo sits. */
export const PHOTO: Rect = { x: 60, y: 580, width: 960, height: 720 };
const BORDER = 16;
/** How far each half starts from the middle. The left room is above and the right one below. */
const APART = { x: 28, y: 350 } as const;

const STRIP_TOP = 120;
const STRIP_HEIGHT = 1500;

export interface Props {
  /** The strip's photos, each `PHOTO` in size. */
  readonly photos: readonly HTMLCanvasElement[];
  readonly strip: HTMLCanvasElement;
  readonly content: Pick<StripContent, "places" | "distance">;
}

/** Returns what paints any one moment of the film onto the same canvas. */
export function createProjector(props: Props): Canvas & { show(scene: Scene): void } {
  const { canvas, pen } = createCanvas(SCREEN.width, SCREEN.height);
  const curtain = paintCurtain();
  return {
    canvas,
    pen,
    show(scene) {
      pen.drawImage(curtain, 0, 0);
      if (scene.strip < 1) paintHalves(pen, props, scene);
      if (scene.words > 0) paintWords(pen, props.content, scene.words);
      if (scene.strip > 0) paintStrip(pen, props.strip, scene.strip);
      if (scene.flash > 0) paintFlash(pen, scene.flash);
    },
  };
}

/** The booth's velvet, dark enough to read on. It never moves, so it is painted once. */
function paintCurtain(): HTMLCanvasElement {
  const { canvas, pen } = createCanvas(SCREEN.width, SCREEN.height);
  const foldWidth = SCREEN.width / 9;
  for (let x = 0; x < SCREEN.width; x += foldWidth) {
    const fold = pen.createLinearGradient(x, 0, x + foldWidth, 0);
    fold.addColorStop(0, COLOURS.velvetShade);
    fold.addColorStop(0.5, COLOURS.velvetLight);
    fold.addColorStop(1, COLOURS.velvetShade);
    pen.fillStyle = fold;
    pen.fillRect(x, 0, foldWidth + 1, SCREEN.height);
  }
  return canvas;
}

function paintHalves(pen: Pen, { photos }: Props, { apart, photo, strip }: Scene): void {
  const picture = photos[photo];
  if (!picture) return;
  const source = splitAtSeam({ x: 0, y: 0, width: PHOTO.width, height: PHOTO.height });
  const place = splitAtSeam(PHOTO);
  isolated(pen, () => {
    pen.globalAlpha = 1 - strip;
    for (const [side, direction] of [
      ["left", -1],
      ["right", 1],
    ] as const) {
      const from = source[side];
      const x = place[side].x + direction * apart * APART.x;
      const y = place[side].y + direction * apart * APART.y;
      const { width, height } = from;
      // The border stops at the seam, so two halves that touch make one frame.
      const paperLeft = side === "left" ? x - BORDER : x;
      pen.fillStyle = COLOURS.paper;
      pen.fillRect(paperLeft, y - BORDER, width + BORDER, height + 2 * BORDER);
      pen.drawImage(picture, from.x, from.y, width, height, x, y, width, height);
    }
  });
}

/** Each city stands in the empty space beside its own room, and the distance above them both. */
function paintWords(pen: Pen, { places, distance }: Props["content"], opacity: number): void {
  const [left, right] = places;
  const beside = PHOTO.width / 4 + 30;
  isolated(pen, () => {
    pen.globalAlpha = opacity;
    if (left && right) {
      const middle = PHOTO.y + PHOTO.height / 2;
      paintCity(pen, left, MIDDLE + beside, middle - APART.y);
      paintCity(pen, right, MIDDLE - beside, middle + APART.y);
    }
    // Only one of them named a city, and the film can't say whose it is.
    const above = distance ?? (right ? null : left);
    if (!above) return;
    const line: TextLine = {
      text: above,
      font: "plain",
      size: 40,
      colour: COLOURS.blush,
      leading: 40,
    };
    drawLines(pen, [line], { x: MIDDLE, middle: 150, align: "centre" });
  });
}

const CITY_SIZE = 84;
const CITY_WIDTH = PHOTO.width / 2 - 40;

/** One word to a line, and all of them smaller when the longest is too wide for the space. */
function paintCity(pen: Pen, name: string, x: number, middle: number): void {
  const words = name.split(" ");
  const widest = Math.max(...words.map((word) => measureText(pen, word, "wordmark", CITY_SIZE)));
  const size = CITY_SIZE * Math.min(1, CITY_WIDTH / widest);
  const lines = words.map(
    (text): TextLine => ({ text, font: "wordmark", size, colour: COLOURS.paper, leading: size }),
  );
  drawLines(pen, lines, { x, middle, align: "centre" });
}

function paintStrip(pen: Pen, strip: HTMLCanvasElement, out: number): void {
  const scale = Math.min(STRIP_HEIGHT / strip.height, PHOTO.width / strip.width);
  const width = strip.width * scale;
  const height = strip.height * scale;
  const top = STRIP_TOP + (STRIP_HEIGHT - height) / 2;
  const y = SCREEN.height + (top - SCREEN.height) * out;
  // Under the strip, which passes over them on its way up.
  isolated(pen, () => {
    pen.globalAlpha = out ** 4;
    const lines = [wordmarkLine(84, COLOURS.paper, COLOURS.blush), linkLine(COLOURS.blush, 62)];
    drawLines(pen, lines, { x: MIDDLE, middle: 1745, align: "centre" });
  });
  isolated(pen, () => {
    pen.shadowColor = "rgb(0 0 0 / 45%)";
    pen.shadowBlur = 60;
    pen.shadowOffsetY = 20;
    pen.drawImage(strip, MIDDLE - width / 2, y, width, height);
  });
}

function paintFlash(pen: Pen, strength: number): void {
  isolated(pen, () => {
    pen.globalAlpha = strength ** 2;
    pen.fillStyle = COLOURS.paper;
    pen.fillRect(0, 0, SCREEN.width, SCREEN.height);
  });
}
