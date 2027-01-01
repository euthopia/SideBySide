import { CODE_WORDS } from "./code-words.ts";

/** A spoken code such as "MINT 4207", without the space: one spelling for each code. */
const SHORT_CODE = /^([A-Z]{3,5})(\d{4})$/;

const randomBelow = (limit: number): number =>
  Math.floor(((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32) * limit);

export function newShortCode(): string {
  const word = CODE_WORDS[randomBelow(CODE_WORDS.length)];
  return `${word}${String(randomBelow(10_000)).padStart(4, "0")}`;
}

/** Accepts a code in any case, with or without spaces and dashes. */
export function parseShortCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s\p{Pd}]/gu, "");
  return SHORT_CODE.test(code) ? code : null;
}

export const displayShortCode = (code: string): string => code.replace(SHORT_CODE, "$1 $2");
