import { describe, expect, it } from "vitest";
import { DARES, dareText, drawDares } from "./dares.ts";
import { PROMPTS } from "./prompts.ts";
import { COMPANIES } from "./vocabulary.ts";

/** A small repeatable generator, so a failing seed can be replayed. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

describe("the deck of dares", () => {
  it("has a name of its own for each, which no pose has either", () => {
    const ids = [...DARES, ...PROMPTS].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(DARES.map(({ text }) => text)).size).toBe(DARES.length);
  });

  it("fits every dare on a card, and above the picture on the smallest phone", () => {
    for (const { text } of DARES) expect(text.length, text).toBeLessThanOrEqual(42);
  });

  it.each(COMPANIES)("lasts several strips for %s", (company) => {
    expect(DARES.filter((dare) => dare.company === company).length).toBeGreaterThanOrEqual(18);
  });

  it("knows its own, and nothing else", () => {
    expect(dareText("penguins")).toBe("Be a row of penguins");
    expect(dareText("tiny-wave")).toBeNull();
  });
});

describe("drawing dares", () => {
  it("never deals one twice, nor one for somebody else", () => {
    for (let seed = 1; seed < 60; seed++) {
      const hand = drawDares({ company: "two", count: 4, random: seeded(seed * 7919) });
      expect(new Set(hand).size).toBe(4);
      for (const id of hand) expect(DARES.find((dare) => dare.id === id)?.company).toBe("two");
    }
  });

  it("leaves out what was dealt before, then brings back what was dealt longest ago", () => {
    const random = seeded(7);
    const all = DARES.filter(({ company }) => company === "one").map(({ id }) => id);
    const [last, ...before] = all;
    expect(drawDares({ company: "one", count: 1, exclude: before, random })).toEqual([last]);
    const again = [...all, ...all.slice(0, 2)];
    expect(drawDares({ company: "one", count: 2, exclude: again, random })).toEqual(
      all.slice(2, 4),
    );
  });
});
