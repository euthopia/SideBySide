import { FILM_IDS } from "@shared/booth/vocabulary.ts";
import { describe, expect, it } from "vitest";
import { developFilm, matchLight, tableFrom } from "./film.ts";
import { FILMS } from "./films.ts";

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

describe("the film collection", () => {
  /** Averages of photographed skin, from deep to fair. */
  const SKIN = [
    [74, 48, 38],
    [141, 96, 72],
    [198, 150, 124],
    [232, 198, 180],
  ] as const;
  const lightOf = ([red, green, blue]: readonly number[]) =>
    0.3 * (red ?? 0) + 0.59 * (green ?? 0) + 0.11 * (blue ?? 0);

  it.each(FILM_IDS)("%s never bleaches or darkens anyone's skin", (film) => {
    const developed = SKIN.map(([red, green, blue]) => {
      const pixels = flat(red, green, blue);
      developFilm(pixels, SIZE, 1, film);
      return lightOf([0, 1, 2].map((channel) => meanOf(pixels, channel)));
    });
    for (const [index, light] of developed.entries()) {
      expect(Math.abs(light - lightOf(SKIN[index] ?? []))).toBeLessThan(26);
    }
    expect(developed).toEqual(developed.toSorted((a, b) => a - b));
  });

  it("has curves that only ever rise, so no tone turns inside out", () => {
    for (const { curves } of Object.values(FILMS)) {
      for (const curve of Object.values(curves)) {
        const table = [...tableFrom(curve)];
        expect(table).toEqual(table.toSorted((a, b) => a - b));
      }
    }
  });

  it("takes all the colour out of black and white", () => {
    const pixels = flat(200, 90, 60);
    developFilm(pixels, SIZE, 1, "silver-kiss");
    expect(Math.abs(meanOf(pixels, 0) - meanOf(pixels, 2))).toBeLessThan(8);
  });
});

describe("matching the light in two rooms", () => {
  const twoRooms = (left: readonly number[], right: readonly number[]) =>
    Uint8ClampedArray.from({ length: SIZE * SIZE * 4 }, (_, index) => {
      const side = (index / 4) % SIZE < SIZE / 2 ? left : right;
      return [...side, 255][index % 4] ?? 0;
    });

  it("brings a warm room and a cold one closer without making them the same", () => {
    const pixels = twoRooms([180, 130, 90], [110, 130, 150]);
    matchLight(pixels, SIZE);
    const gap = (channel: number) =>
      Math.abs((pixels[channel] ?? 0) - (pixels[(SIZE - 1) * 4 + channel] ?? 0));
    expect(gap(0)).toBeLessThan(50);
    expect(gap(2)).toBeLessThan(45);
    expect(gap(0)).toBeGreaterThan(10);
  });

  it("leaves two rooms with the same light alone", () => {
    const pixels = twoRooms([140, 120, 100], [140, 120, 100]);
    const before = pixels.slice();
    matchLight(pixels, SIZE);
    expect(pixels).toEqual(before);
  });
});
