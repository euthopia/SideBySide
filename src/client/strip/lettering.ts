import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource-variable/dm-sans";
import "@fontsource/shrikhand/latin-400.css";
import type { Pen } from "./canvas.ts";
import type { Point } from "./geometry.ts";
import { paintHeart } from "./marks.ts";

const FONTS = {
  wordmark: (size: number) => `italic 500 ${size}px "Cormorant Garamond", Georgia, serif`,
  pop: (size: number) => `400 ${size}px "Shrikhand", Georgia, serif`,
  display: (size: number) => `500 ${size}px "Cormorant Garamond", Georgia, serif`,
  plain: (size: number) => `400 ${size}px "DM Sans Variable", system-ui, sans-serif`,
  /** Only for what somebody wrote themselves. Whoever uses it brings its stylesheet. */
  hand: (size: number) => `400 ${size}px "Reenie Beanie", "Bradley Hand", cursive`,
} as const;
export type FontName = keyof typeof FONTS;

/**
 * Canvas silently falls back to a system font unless the real one is ready first. If a font cannot
 * be fetched that fallback is right: a print in Georgia beats no print.
 */
export async function loadLettering(
  names: readonly FontName[] = ["wordmark", "pop", "display", "plain"],
): Promise<void> {
  await Promise.allSettled(names.map((name) => document.fonts.load(FONTS[name](40))));
}

export interface TextLine {
  readonly text: string;
  readonly font: FontName;
  readonly size: number;
  readonly colour: string;
  /** Distance from the previous baseline. */
  readonly leading: number;
  /** Leaves room for a heart after the text, and draws it unless the colour is null. */
  readonly heart?: { readonly colour: string | null };
}

export interface PlacedLine {
  readonly left: number;
  readonly right: number;
  readonly baseline: number;
  /** Centre and width of the heart space, when the line has one. */
  readonly heart: (Point & { readonly size: number }) | null;
}

export type Align = "left" | "centre" | "right";

const HEART_GAP = 0.16;
const HEART_SIZE = 0.34;

export function measureText(pen: Pen, text: string, font: FontName, size: number): number {
  pen.font = FONTS[font](size);
  return pen.measureText(text).width;
}

/** Cap height of the first line, near enough for centring a block by eye. */
const ASCENT = 0.62;

export interface BlockPlace {
  readonly x: number;
  readonly middle: number;
  readonly align: Align;
  /** A taller block is scaled down as a whole to fit. */
  readonly maxHeight?: number;
}

/** Draws lines as one block centred vertically on `middle`, and reports where each one went. */
export function drawLines(
  pen: Pen,
  lines: readonly TextLine[],
  { x, middle, align, maxHeight = Number.POSITIVE_INFINITY }: BlockPlace,
): PlacedLine[] {
  const natural = blockHeight(lines);
  const scale = Math.min(1, maxHeight / natural);
  const [first] = lines;
  let baseline = middle - (natural * scale) / 2 + (first?.size ?? 0) * scale * ASCENT;
  return lines.map((line, index) => {
    if (index > 0) baseline += line.leading * scale;
    return drawLine(pen, { ...line, size: line.size * scale }, { x, baseline, align });
  });
}

const blockHeight = ([first, ...others]: readonly TextLine[]): number =>
  others.reduce((sum, line) => sum + line.leading, (first?.size ?? 0) * ASCENT);

function drawLine(
  pen: Pen,
  line: TextLine,
  place: { x: number; baseline: number; align: Align },
): PlacedLine {
  const textWidth = measureText(pen, line.text, line.font, line.size);
  const heartSpace = line.heart ? line.size * (HEART_GAP + HEART_SIZE) : 0;
  const width = textWidth + heartSpace;
  const left = place.x - width * { left: 0, centre: 0.5, right: 1 }[place.align];

  pen.textAlign = "left";
  pen.textBaseline = "alphabetic";
  pen.fillStyle = line.colour;
  pen.fillText(line.text, left, place.baseline);

  const heart = line.heart
    ? {
        x: left + width - (line.size * HEART_SIZE) / 2,
        y: place.baseline - line.size * 0.24,
        size: line.size * HEART_SIZE,
      }
    : null;
  if (heart && line.heart?.colour) paintHeart(pen, heart, line.heart.colour);
  return { left, right: left + width, baseline: place.baseline, heart };
}
