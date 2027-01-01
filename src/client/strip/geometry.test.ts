import { describe, expect, it } from "vitest";
import { centreCrop, printLayout, STRIP_LAYOUT, splitAtSeam } from "./geometry.ts";

describe("print layout", () => {
  it("fills exactly 1080 x 3240 with four photos", () => {
    expect([STRIP_LAYOUT.width, STRIP_LAYOUT.height]).toEqual([1080, 3240]);
    expect(STRIP_LAYOUT.photos).toHaveLength(4);
  });

  it.each([1, 4])("keeps %i photos 4:3, apart, and clear of the footer", (count) => {
    const { photos, footer, gap, width, height } = printLayout(count);
    for (const [index, photo] of photos.entries()) {
      expect(photo.width / photo.height).toBeCloseTo(4 / 3);
      expect(photo.x + photo.width / 2).toBe(width / 2);
      const next = photos[index + 1];
      expect((next?.y ?? footer.y) - (photo.y + photo.height)).toBe(next ? gap : 0);
    }
    expect(footer.y + footer.height).toBe(height);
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
