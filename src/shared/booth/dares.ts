import { shuffled } from "../shuffled.ts";
import { DARES } from "./dares.data.ts";
import type { Company } from "./vocabulary.ts";

export { DARES, type Dare } from "./dares.data.ts";

const textsById = new Map(DARES.map(({ id, text }) => [id, text]));

/** Null for anything that isn't a dare. */
export const dareText = (id: string): string | null => textsById.get(id) ?? null;

interface Draw {
  readonly company: Company;
  readonly count: number;
  /** Ids to avoid, in the order they were dealt. */
  readonly exclude?: readonly string[];
  /** 0 <= n < 1. */
  readonly random: () => number;
}

/** Deals dares without repeats. When the deck runs out, whatever was dealt longest ago comes back. */
export function drawDares({ company, count, exclude = [], random }: Draw): string[] {
  const ids = DARES.filter((dare) => dare.company === company).map(({ id }) => id);
  const lastDealt = (id: string) => exclude.lastIndexOf(id);
  return shuffled(ids, random)
    .sort((a, b) => lastDealt(a) - lastDealt(b))
    .slice(0, count);
}
