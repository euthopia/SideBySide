import { describe, expect, it } from "vitest";
import { FRAMES_PER_SECOND, REVEAL_SECONDS, sceneAt, TOUCH } from "./timeline.ts";

const film = Array.from({ length: REVEAL_SECONDS * FRAMES_PER_SECOND }, (_, frame) =>
  sceneAt(frame / FRAMES_PER_SECOND),
);

describe("the reveal", () => {
  it("opens on two rooms and ends on the whole strip", () => {
    expect(film.at(0)).toMatchObject({ apart: 1, photo: 0, flash: 0, strip: 0 });
    expect(film.at(-1)).toMatchObject({ apart: 0, photo: 3, flash: 0, strip: 1 });
  });

  it("flashes as the halves touch, not before", () => {
    expect(sceneAt(TOUCH - 0.01).flash).toBe(0);
    expect(sceneAt(TOUCH)).toMatchObject({ apart: 0, flash: 1 });
  });

  it("shows all four photos in order, each with one flash, before the strip comes out", () => {
    const shown = film.map(({ photo }) => photo);
    expect([...new Set(shown)]).toEqual([0, 1, 2, 3]);
    expect(shown).toEqual(shown.toSorted());
    const flashes = film.filter(({ flash }, at) => flash > (film[at - 1]?.flash ?? 0));
    expect(flashes).toHaveLength(4);
    expect(flashes.every(({ strip }) => strip === 0)).toBe(true);
  });
});
