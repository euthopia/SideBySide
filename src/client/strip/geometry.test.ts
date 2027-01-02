import { FRAME_IDS } from "@shared/booth/vocabulary.ts";
import { describe, expect, it } from "vitest";
import { layoutOn, squareOn } from "./frames/index.ts";
import { centreCrop, rowsOf, STRIP_SIZE, splitAtSeam } from "./geometry.ts";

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

describe("six photos", () => {
  it.each(FRAME_IDS)("go two by three on %s, clear of the footer and the edges", (frame) => {
    const { photos, footer, gap, margin, width, height } = layoutOn(frame, 6);
    expect(photos).toHaveLength(6);
    for (const photo of photos) expect(photo.width / photo.height).toBeCloseTo(4 / 3);
    const [first, , third] = photos;
    expect((third?.y ?? 0) - ((first?.y ?? 0) + (first?.height ?? 0))).toBeCloseTo(gap);
    const last = photos.at(-1);
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(width - margin);
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeCloseTo(footer.y);
    expect(footer.y + footer.height).toBe(height);
  });
});

describe("portrait photos", () => {
  it.each(FRAME_IDS)("go two to a row on %s, near enough a 4 by 6 inch print", (frame) => {
    const { photos, footer, margin, width, height } = layoutOn(frame, 4, "portrait");
    expect(photos).toHaveLength(4);
    for (const photo of photos) expect(photo.width / photo.height).toBeCloseTo(3 / 4);
    expect(photos[1]?.y).toBe(photos[0]?.y);
    const last = photos.at(-1);
    expect((last?.x ?? 0) + (last?.width ?? 0)).toBeCloseTo(width - margin);
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeCloseTo(footer.y);
    expect(height / width).toBeGreaterThan(1.4);
    expect(height / width).toBeLessThan(1.6);
  });

  it("leave no hole when there are three", () => {
    const layout = layoutOn("red-thread", 3, "portrait");
    const last = layout.photos.at(-1);
    expect((last?.x ?? 0) + (last?.width ?? 0) / 2).toBeCloseTo(layout.width / 2);
    expect(rowsOf(layout)).toHaveLength(2);
    expect(rowsOf(layoutOn("red-thread", 4))).toHaveLength(4);
  });

  it("fill the card that a GIF is made of", () => {
    const [photo] = layoutOn("ivory-classic", 1, "portrait").photos;
    expect((photo?.width ?? 0) / (photo?.height ?? 1)).toBeCloseTo(3 / 4);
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
