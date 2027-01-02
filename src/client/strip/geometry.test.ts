import { FRAME_IDS } from "@shared/booth/vocabulary.ts";
import { describe, expect, it } from "vitest";
import { layoutOn, squareOn } from "./frames/index.ts";
import { centreCrop, STRIP_SIZE, splitAtSeam } from "./geometry.ts";

describe("print layout", () => {
  it.each(FRAME_IDS)("fills a 1:3 strip on %s, with 4:3 photos clear of the footer", (frame) => {
    for (const count of [1, 4]) {
      const { photos, footer, gap, width, height } = layoutOn(frame, count);
      expect(photos).toHaveLength(count);
      for (const [index, photo] of photos.entries()) {
        expect(photo.width / photo.height).toBeCloseTo(4 / 3);
        expect(photo.x + photo.width / 2).toBe(width / 2);
        const next = photos[index + 1];
        expect((next?.y ?? footer.y) - (photo.y + photo.height)).toBe(next ? gap : 0);
      }
      expect(footer.y + footer.height).toBe(height);
      if (count === 4) expect({ width, height }).toEqual(STRIP_SIZE);
    }
  });
});

describe("the square print", () => {
  it.each(FRAME_IDS)("puts four 4:3 photos two by two on %s", (frame) => {
    const { photos, footer, gap, margin, width } = squareOn(frame);
    const [first, second, third] = photos;
    expect(photos).toHaveLength(4);
    for (const photo of photos) expect(photo.width / photo.height).toBeCloseTo(4 / 3);
    expect((second?.x ?? 0) - ((first?.x ?? 0) + (first?.width ?? 0))).toBeCloseTo(gap);
    expect((second?.x ?? 0) + (second?.width ?? 0)).toBeCloseTo(width - margin);
    expect((third?.y ?? 0) + (third?.height ?? 0)).toBeCloseTo(footer.y);
  });
});

describe("the seam", () => {
  it("splits a frame into two 2:3 halves that share an edge", () => {
    const frame = { x: 88, y: 72, width: 904, height: 678 };
    const { left, right } = splitAtSeam(frame);
    expect(left.width / left.height).toBeCloseTo(2 / 3);
    expect(left.x + left.width).toBe(right.x);
    expect(right.x + right.width).toBe(frame.x + frame.width);
  });
});

describe("centre crop", () => {
  it("trims the sides of a wide source and the ends of a tall one", () => {
    expect(centreCrop({ width: 400, height: 300 }, 1)).toEqual({
      x: 50,
      y: 0,
      width: 300,
      height: 300,
    });
    expect(centreCrop({ width: 300, height: 400 }, 1)).toEqual({
      x: 0,
      y: 50,
      width: 300,
      height: 300,
    });
  });
});
