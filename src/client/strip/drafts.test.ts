import { FRAME_IDS } from "@shared/booth/vocabulary.ts";
import { describe, expect, it, vi } from "vitest";
import type { StripContent } from "../booth/contracts.ts";
import { draftSize, keepLast } from "./drafts.ts";
import { layoutOn } from "./frames/index.ts";

const rows = [{ kind: "full", photo: new Blob(["a"]) }] as const;
const content: StripContent = {
  frame: "ivory-classic",
  film: "original",
  rows,
  date: null,
  places: [],
  distance: null,
  firstStrip: false,
};
const size = { width: 912, height: 684 };

describe("photos for a draft", () => {
  it("come in one size, whatever the paper", () => {
    for (const [count, shape] of [
      [4, "landscape"],
      [4, "portrait"],
      [6, "landscape"],
    ] as const) {
      const sizes = FRAME_IDS.map((frame) => {
        const [place] = layoutOn(frame, count, shape).photos;
        if (!place) throw new Error("No photo on this paper");
        const { width, height } = draftSize(place);
        return `${width} x ${Math.round(height)}`;
      });
      expect(new Set(sizes).size).toBe(1);
    }
  });

  it("are developed once for every paper, and again for another film or another photo", async () => {
    const develop = vi.fn(async () => ({}));
    const letGo = vi.fn();
    const photos = keepLast(develop, letGo);
    const first = await photos(content, size);
    expect(await photos({ ...content, frame: "cherry-crush" }, size)).toBe(first);
    expect(letGo).not.toHaveBeenCalled();

    await photos({ ...content, film: "milk-tea" }, size);
    expect(letGo).toHaveBeenCalledExactlyOnceWith(first);
    await photos(
      { ...content, film: "milk-tea", rows: [{ kind: "full", photo: new Blob(["b"]) }] },
      size,
    );
    expect(develop).toHaveBeenCalledTimes(3);
  });

  it("are asked for again after they could not be developed", async () => {
    const develop = vi.fn(async () => ({}));
    develop.mockRejectedValueOnce(new Error("Out of memory"));
    const photos = keepLast(develop, vi.fn());
    await expect(photos(content, size)).rejects.toThrow();
    await expect(photos(content, size)).resolves.toEqual({});
  });
});
