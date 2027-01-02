import type { StripContent } from "../booth/contracts.ts";
import { hasSamePhotos } from "../booth/strip-rows.ts";
import { PRINT_WIDTH, type Rect } from "./geometry.ts";

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** About as wide as the widest place for a photo on any paper, alone in its row or beside another. */
const WIDTH = { alone: 912, beside: 448 } as const;

/** One size for every paper, near enough to choose by. */
export function draftSize(place: Rect): Size {
  const width = place.width > PRINT_WIDTH / 2 ? WIDTH.alone : WIDTH.beside;
  return { width, height: (width * place.height) / place.width };
}

/**
 * Developing is most of the work in a strip, and another paper changes nothing about the photos. So this
 * keeps the last ones until they are wanted some other way, and then lets go of them.
 *
 * For drawing one strip at a time: asking for others takes the last ones back.
 */
export function keepLast<T>(
  develop: (content: StripContent, size: Size) => Promise<T>,
  letGo: (developed: T) => void,
): (content: StripContent, size: Size) => Promise<T> {
  let last: { content: StripContent; size: Size; developed: Promise<T> } | null = null;
  return (content, size) => {
    if (last && isSame(last, { content, size })) return last.developed;
    last?.developed.then(letGo, () => undefined);
    const developed = develop(content, size);
    const made = { content, size, developed };
    last = made;
    developed.catch(() => {
      if (last === made) last = null;
    });
    return developed;
  };
}

interface Order {
  readonly content: StripContent;
  readonly size: Size;
}

const isSame = (a: Order, b: Order): boolean =>
  a.content.film === b.content.film &&
  a.content.strength === b.content.strength &&
  Math.round(a.size.width) === Math.round(b.size.width) &&
  Math.round(a.size.height) === Math.round(b.size.height) &&
  hasSamePhotos(a.content.rows, b.content.rows);
