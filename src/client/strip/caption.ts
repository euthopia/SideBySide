import type { StripContent } from "../booth/contracts.ts";
import type { Pen } from "./canvas.ts";
import { type FontName, measureText, type TextLine } from "./lettering.ts";

export type Caption = Pick<StripContent, "places" | "distance" | "date" | "firstStrip">;

export interface Inks {
  readonly strong: string;
  readonly soft: string;
  readonly heart: string;
}

const LINK = "sidebyside.cognitivexr.app";
const SEPARATOR = " · ";
/** Long names may shrink this far before they are broken onto separate lines. */
const SMALLEST_JOINED = 0.84;

export const wordmarkLine = (size: number, colour: string, heart: string | null): TextLine => ({
  text: "side by side",
  font: "wordmark",
  size,
  colour,
  leading: size,
  heart: { colour: heart },
});

export const linkLine = (colour: string, leading = 46): TextLine => ({
  text: LINK,
  font: "plain",
  size: 26,
  colour,
  leading,
});

/** Places, then distance and date, never wider than `maxWidth` however long the names are. */
export function detailLines(pen: Pen, caption: Caption, inks: Inks, maxWidth: number): TextLine[] {
  const facts = [caption.distance, caption.date].filter((fact) => fact !== null);
  const fitWords = (parts: readonly string[], font: FontName, size: number) =>
    fitParts(parts, size, maxWidth, (text, at) => measureText(pen, text, font, at));
  return [
    ...fitWords(caption.places, "display", 50).map(({ text, size }) => ({
      text,
      size,
      font: "display" as const,
      colour: inks.strong,
      leading: size * 1.24,
    })),
    ...fitWords(facts, "plain", 31).map(({ text, size }) => ({
      text,
      size,
      font: "plain" as const,
      colour: inks.soft,
      leading: size * 1.6,
    })),
  ];
}

export interface FittedText {
  readonly text: string;
  readonly size: number;
}

/** Joins parts on one line if they fit there, and otherwise gives each its own, shrunk to fit. */
export function fitParts(
  parts: readonly string[],
  size: number,
  maxWidth: number,
  measure: (text: string, size: number) => number,
): FittedText[] {
  const fitOne = (text: string): FittedText => ({
    text,
    size: Math.floor(size * Math.min(1, maxWidth / measure(text, size))),
  });
  if (parts.length === 0) return [];
  const joined = fitOne(parts.join(SEPARATOR));
  return parts.length === 1 || joined.size >= size * SMALLEST_JOINED ? [joined] : parts.map(fitOne);
}
