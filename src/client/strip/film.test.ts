import { describe, expect, it } from "vitest";
import { developFilm } from "./film.ts";

const SIZE = 64;
const flat = (red: number, green: number, blue: number) =>
  Uint8ClampedArray.from(
    { length: SIZE * SIZE * 4 },
    (_, i) => [red, green, blue, 255][i % 4] ?? 0,
  );

const meanOf = (pixels: Uint8ClampedArray, channel: number) =>
  pixels.reduce((sum, value, i) => (i % 4 === channel ? sum + value : sum), 0) / (SIZE * SIZE);

describe("film", () => {
  it("develops the same pixels every time", () => {
    const first = flat(200, 160, 140);
    const second = flat(200, 160, 140);
    developFilm(first, SIZE, 2);
    developFilm(second, SIZE, 2);
    expect(first).toEqual(second);
  });

  it("gives each photo its own grain", () => {
    const first = flat(200, 160, 140);
    const second = flat(200, 160, 140);
    developFilm(first, SIZE, 1);
    developFilm(second, SIZE, 2);
    expect(first).not.toEqual(second);
  });

  it("keeps skin tones close, slightly warmer, and opaque", () => {
    const pixels = flat(214, 170, 148);
    developFilm(pixels, SIZE, 1);
    expect(Math.abs(meanOf(pixels, 0) - 214)).toBeLessThan(8);
    expect(Math.abs(meanOf(pixels, 1) - 170)).toBeLessThan(8);
    expect(Math.abs(meanOf(pixels, 2) - 148)).toBeLessThan(8);
    expect(meanOf(pixels, 0) - meanOf(pixels, 2)).toBeGreaterThan(214 - 148);
    expect(meanOf(pixels, 3)).toBe(255);
  });
});
