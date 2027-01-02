import { describe, expect, it } from "vitest";
import { cornerOf, middleOf } from "./place.ts";

const SIZE = 0.34;
const PRINTS = { strip: 3, square: 1.1, six: 1.35 };

describe("where a new sticker lands", () => {
  it.each(Object.entries(PRINTS))(
    "is whole on a %s, wherever somebody has scrolled",
    (_, ratio) => {
      for (const top of [-0.2, 0, 0.4, 0.95]) {
        const landing = { seen: { top, bottom: top + 0.3 }, ratio, size: SIZE };
        for (const { x, y } of [
          middleOf(landing),
          cornerOf(landing, "left"),
          cornerOf(landing, "right"),
        ]) {
          const tall = (SIZE * 1.2) / ratio / 2;
          expect(x - SIZE / 2).toBeGreaterThanOrEqual(0);
          expect(x + SIZE / 2).toBeLessThanOrEqual(1);
          expect(y - tall).toBeGreaterThanOrEqual(-1e-9);
          expect(y + tall).toBeLessThanOrEqual(1 + 1e-9);
        }
      }
    },
  );

  it("keeps Pip and Fig off the lettering, on a side each", () => {
    const landing = { seen: { top: 0, bottom: 1 }, ratio: 1.1, size: SIZE };
    const pip = cornerOf(landing, "left");
    expect(pip.y + (SIZE * 1.2) / 1.1 / 2).toBeCloseTo(0.8);
    expect(pip.x).toBeLessThan(cornerOf(landing, "right").x);
  });
});
