import { describe, expect, it } from "vitest";
import { linkToWardrobe, wardrobeFrom } from "./wardrobe-link.ts";

const packed = {
  pictures: 3,
  earned: ["studio", "campus", "berry", "sailor"],
  wearing: { pip: "berry", fig: "sailor" },
} as const;

describe("a link to the wardrobe", () => {
  it("carries everything earned, where the server can’t see it", () => {
    const link = new URL(linkToWardrobe(packed));
    expect(link.search).toBe("");
    expect(wardrobeFrom(link.hash)).toEqual(packed);
  });

  it("is nothing when it is damaged or made up", () => {
    for (const hash of [
      "",
      "#looks=",
      "#looks=x.berry.berry",
      "#looks=99999.berry.berry",
      "#looks=3.gone.berry",
    ]) {
      expect(wardrobeFrom(hash)).toBeNull();
    }
  });

  it("leaves out looks this version doesn’t know", () => {
    expect(wardrobeFrom("#looks=2.berry.studio.berry.from-the-future")?.earned).toEqual(["berry"]);
  });
});
