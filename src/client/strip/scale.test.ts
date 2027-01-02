import { FRAME_IDS } from "@shared/booth/vocabulary.ts";
import { describe, expect, it } from "vitest";
import { layoutOn, squareOn } from "./frames/index.ts";
import { MOST_DOTS, sharpestScale } from "./scale.ts";

/** What people call HD, for each photo on a print and not only for the print. */
const HD = 1280;

describe("how sharp a print is", () => {
  it.each(FRAME_IDS)("gives every photo on %s at least an HD picture’s width", (frame) => {
    for (const layout of [layoutOn(frame, 4), layoutOn(frame, 6), squareOn(frame)]) {
      const scale = sharpestScale(layout);
      expect((layout.photos[0]?.width ?? 0) * scale).toBeGreaterThanOrEqual(HD - 60);
    }
    expect(
      (layoutOn(frame, 4).photos[0]?.width ?? 0) * sharpestScale(layoutOn(frame, 4)),
    ).toBeGreaterThanOrEqual(1700);
  });

  it.each(FRAME_IDS)("never asks a phone for more than it can draw, on %s", (frame) => {
    const dots = (layout: ReturnType<typeof layoutOn>, copies = 1) =>
      layout.width * copies * layout.height * sharpestScale(layout, copies) ** 2;
    for (const layout of [
      layoutOn(frame, 1),
      layoutOn(frame, 4),
      layoutOn(frame, 6),
      squareOn(frame),
    ]) {
      expect(dots(layout)).toBeLessThanOrEqual(MOST_DOTS + 1);
    }
    expect(dots(layoutOn(frame, 4), 2)).toBeLessThanOrEqual(MOST_DOTS + 1);
  });
});
