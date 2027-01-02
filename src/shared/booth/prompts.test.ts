import { describe, expect, it } from "vitest";
import { choosePrompts, PROMPTS, promptText, seamPoseOf } from "./prompts.ts";

/** A small repeatable generator, so a failing seed can be replayed. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const SEEDS = Array.from({ length: 60 }, (_, index) => index * 7919 + 1);
const promptOf = (id: string) => PROMPTS.find((prompt) => prompt.id === id);

describe("the prompt library", () => {
  it("gives every prompt its own id and text", () => {
    expect(new Set(PROMPTS.map((prompt) => prompt.id)).size).toBe(86);
    expect(new Set(PROMPTS.map((prompt) => prompt.text)).size).toBe(86);
  });

  it("looks up text and seam poses", () => {
    expect(promptText("half-a-heart")).toBe("Make half a heart each");
    expect(seamPoseOf("half-a-heart")).toBe("heart");
    expect(seamPoseOf("tiny-wave")).toBeNull();
  });

  it("still has something to say about an unknown id", () => {
    expect(promptText("from-the-future")).not.toBe("");
    expect(seamPoseOf("from-the-future")).toBeNull();
  });
});

describe("choosing prompts", () => {
  it("fills a strip from the mood without repeats", () => {
    for (const seed of SEEDS) {
      const ids = choosePrompts({
        audience: "solo",
        mood: "cool",
        count: 4,
        random: seeded(seed),
      });
      expect(new Set(ids).size).toBe(4);
      for (const id of ids) expect(promptOf(id)).toMatchObject({ mood: "cool", audience: "solo" });
    }
  });

  it("mixes solo prompts into a group strip but never remote ones", () => {
    const audiences = new Set(
      SEEDS.flatMap((seed) =>
        choosePrompts({ audience: "group", mood: "sweet", count: 4, random: seeded(seed) }),
      ).map((id) => promptOf(id)?.audience),
    );
    expect(audiences).toEqual(new Set(["solo", "group"]));
  });

  it("draws a surprise from several moods", () => {
    const ids = SEEDS.flatMap((seed) =>
      choosePrompts({ audience: "solo", mood: "surprise", count: 4, random: seeded(seed) }),
    );
    expect(new Set(ids.map((id) => promptOf(id)?.mood)).size).toBe(4);
  });

  it("always puts a seam pose on a remote strip when the mood has one", () => {
    for (const mood of ["sweet", "chaotic", "surprise"] as const) {
      for (const seed of SEEDS) {
        const ids = choosePrompts({ audience: "remote", mood, count: 4, random: seeded(seed) });
        expect(new Set(ids).size).toBe(4);
        expect(ids.some((id) => seamPoseOf(id) !== null)).toBe(true);
      }
    }
  });

  it("avoids excluded prompts, widening to other moods when the mood runs out", () => {
    const exclude = PROMPTS.filter((p) => p.audience === "solo" && p.mood === "sweet").map(
      (p) => p.id,
    );
    const ids = choosePrompts({
      audience: "solo",
      mood: "sweet",
      count: 1,
      exclude,
      random: seeded(3),
    });
    expect(ids).toHaveLength(1);
    expect(exclude).not.toContain(ids[0]);
  });

  it("reuses excluded prompts rather than coming back short", () => {
    const exclude = PROMPTS.map((prompt) => prompt.id);
    const ids = choosePrompts({
      audience: "remote",
      mood: "cool",
      count: 4,
      exclude,
      random: seeded(5),
    });
    expect(new Set(ids).size).toBe(4);
  });
});
