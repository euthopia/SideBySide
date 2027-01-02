import { describe, expect, it } from "vitest";
import { FRAMES_PER_SECOND, REVEAL_SECONDS, sceneAt, TOUCH } from "./timeline.ts";

const filmOf = (shots: number) =>
  Array.from({ length: REVEAL_SECONDS * FRAMES_PER_SECOND }, (_, frame) =>
    sceneAt(frame / FRAMES_PER_SECOND, shots),
  );

describe("the reveal", () => {
  it("opens on two rooms and ends on the whole strip", () => {
    const film = filmOf(4);
    expect(film.at(0)).toMatchObject({ apart: 1, photo: 0, flash: 0, strip: 0 });
    expect(film.at(-1)).toMatchObject({ apart: 0, photo: 3, flash: 0, strip: 1 });
  });

  it("flashes as the halves touch, not before", () => {
    expect(sceneAt(TOUCH - 0.01, 4).flash).toBe(0);
    expect(sceneAt(TOUCH, 4)).toMatchObject({ apart: 0, flash: 1 });
  });

  it.each([4, 6])(
    "shows all %i photos in order, each with one flash, before the print",
    (shots) => {
      const film = filmOf(shots);
      const shown = film.map(({ photo }) => photo);
      expect([...new Set(shown)]).toEqual([0, 1, 2, 3, 4, 5].slice(0, shots));
      expect(shown).toEqual(shown.toSorted());
      const flashes = film.filter(({ flash }, at) => flash > (film[at - 1]?.flash ?? 0));
      expect(flashes).toHaveLength(shots);
      expect(flashes.every(({ strip }) => strip === 0)).toBe(true);
    },
  );
});
