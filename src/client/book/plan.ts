/** What goes on which page, and where a wish breaks. Nothing here draws. */

/** What a page needs to know about a strip before it is drawn. */
interface Worded {
  /** Who it is from, or empty. */
  readonly from: string;
  readonly wish: string;
}

export interface Page<T> {
  /** Strips with room for words under them, or a wall of strips with no more than a name. */
  readonly kind: "wishes" | "wall";
  readonly items: readonly T[];
}

const PER_PAGE = { wishes: 3, wall: 8 } as const;

/** Wishes first, in the order they were given, and then everybody who let the photos speak. */
export function planPages<T extends Worded>(gifts: readonly T[]): Page<T>[] {
  const withWish = gifts.filter(({ wish }) => wish !== "");
  const without = gifts.filter(({ wish }) => wish === "");
  const wishes = inGroups(withWish, PER_PAGE.wishes);
  const last = wishes.at(-1);
  const before = wishes.at(-2);
  if (last?.length === 1 && before) {
    wishes.splice(-2, 2, before.slice(0, -1), [...before.slice(-1), ...last]);
  }
  return [
    ...wishes.map((items): Page<T> => ({ kind: "wishes", items })),
    ...inGroups(without, PER_PAGE.wall).map((items): Page<T> => ({ kind: "wall", items })),
  ];
}

function inGroups<T>(items: readonly T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let at = 0; at < items.length; at += size) groups.push(items.slice(at, at + size));
  return groups;
}

type Measure = (text: string) => number;

/** Breaks between words, and inside one only when no line could hold it. */
export const wrapWords = (text: string, width: number, measure: Measure): string[] =>
  text.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const line = lines.at(-1);
      const longer = `${line} ${word}`;
      if (line !== undefined && measure(longer) <= width) lines.splice(-1, 1, longer);
      else lines.push(...piecesOf(word, width, measure));
    }
    return lines;
  });

/** By whole characters, so an emoji is never cut in two. */
function piecesOf(word: string, width: number, measure: Measure): string[] {
  if (measure(word) <= width) return [word];
  const pieces = [""];
  for (const { segment } of new Intl.Segmenter().segment(word)) {
    const longer = pieces.at(-1) + segment;
    if (measure(longer) <= width) pieces.splice(-1, 1, longer);
    else pieces.push(segment);
  }
  return pieces.filter(Boolean);
}
