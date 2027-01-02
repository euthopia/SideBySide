import type { FilmId } from "@shared/booth/vocabulary.ts";
import { type Curve, FILMS } from "./films.ts";
import { seededRandom } from "./random.ts";

/** A prime-sized tile, so its repeat never lines up with the photo's own edges. */
const TILE = 251;

/** What a film does to one pixel: three look-up tables, how much colour it keeps, and its grain. */
interface Emulsion {
  readonly red: Float32Array;
  readonly green: Float32Array;
  readonly blue: Float32Array;
  readonly saturation: number;
  readonly grain: number;
}

/** Blacks lift a little, highlights roll off, and blue falls slightly behind red. */
const ORIGINAL: Emulsion = {
  red: toneCurve(1.012, 9),
  green: toneCurve(1, 7),
  blue: toneCurve(0.972, 7),
  saturation: 1,
  grain: 4.6,
};

function toneCurve(gain: number, lift: number): Float32Array {
  return Float32Array.from({ length: 256 }, (_, value) => {
    const level = value / 255;
    const shoulder = level - 0.045 * level ** 3;
    return lift + shoulder * gain * (255 - lift);
  });
}

const STEP = 255 / 4;

/** A smooth line through the five points, so skies and cheeks never show a band. */
export function tableFrom(curve: Curve): Float32Array {
  const at = (index: number) => curve[Math.min(Math.max(index, 0), 4)] ?? 0;
  return Float32Array.from({ length: 256 }, (_, value) => {
    const index = Math.min(Math.floor(value / STEP), 3);
    const t = value / STEP - index;
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    const slopeIn = (to - before) / 2;
    const slopeOut = (after - from) / 2;
    const level =
      from +
      slopeIn * t +
      (3 * (to - from) - 2 * slopeIn - slopeOut) * t ** 2 +
      (2 * (from - to) + slopeIn + slopeOut) * t ** 3;
    return Math.min(Math.max(level, 0), 255);
  });
}

const emulsions = new Map<FilmId, Emulsion>([["original", ORIGINAL]]);

function emulsionOf(film: FilmId): Emulsion {
  const known = emulsions.get(film);
  if (known || film === "original") return known ?? ORIGINAL;
  const { curves, saturation, grain } = FILMS[film];
  const made = {
    red: tableFrom(curves.red),
    green: tableFrom(curves.green),
    blue: tableFrom(curves.blue),
    saturation,
    grain,
  };
  emulsions.set(film, made);
  return made;
}

let grainTile: Float32Array | null = null;

/** Each cell averages with two neighbours, which clumps the noise like grain instead of static. */
function grain(): Float32Array {
  if (grainTile) return grainTile;
  const random = seededRandom(1839);
  const noise = Float32Array.from({ length: TILE * TILE }, () => random() + random() - 1);
  const at = (index: number) => noise[index % noise.length] ?? 0;
  grainTile = noise.map((value, index) => value + 0.5 * at(index + 1) + 0.5 * at(index + TILE));
  return grainTile;
}

/** Tones RGBA pixels in place and adds fine grain, strongest in the midtones. */
export function developFilm(
  pixels: Uint8ClampedArray,
  width: number,
  seed: number,
  film: FilmId = "original",
): void {
  const { red: reds, green: greens, blue: blues, saturation, grain: strength } = emulsionOf(film);
  const tile = grain();
  const offset = Math.floor(seededRandom(seed)() * tile.length);
  const level = (value: number) => Math.min(Math.max(Math.round(value), 0), 255);
  for (let index = 0; index < pixels.length; index += 4) {
    const pixel = index / 4;
    const row = Math.floor(pixel / width) % TILE;
    const column = (pixel % width) % TILE;
    let r = pixels[index] ?? 0;
    let g = pixels[index + 1] ?? 0;
    let b = pixels[index + 2] ?? 0;
    if (saturation !== 1) {
      const grey = 0.3 * r + 0.59 * g + 0.11 * b;
      r = level(grey + (r - grey) * saturation);
      g = level(grey + (g - grey) * saturation);
      b = level(grey + (b - grey) * saturation);
    }
    const red = reds[r] ?? 0;
    const green = greens[g] ?? 0;
    const blue = blues[b] ?? 0;
    const light = (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
    const midtone = 0.35 + 2.6 * light * (1 - light);
    const speck = (tile[(row * TILE + column + offset) % tile.length] ?? 0) * strength;
    pixels[index] = red + speck * midtone;
    pixels[index + 1] = green + speck * midtone;
    pixels[index + 2] = blue + speck * midtone;
  }
}

/** Half way is enough to sit together. All the way would make a bright room and a dark one both grey. */
const MATCH = 0.5;
const MOST = 1.3;

/**
 * Brings the light in two rooms closer together, before the film goes on. A warm lamp and a cold
 * window each move towards the middle, so the halves look like one evening.
 */
export function matchLight(pixels: Uint8ClampedArray, width: number): void {
  const half = Math.floor(width / 2);
  const left = averageOf(pixels, width, 0, half);
  const right = averageOf(pixels, width, half, width);
  const gains = (own: readonly number[], other: readonly number[]) =>
    own.map((value, channel) => {
      const middle = (value + (other[channel] ?? value)) / 2;
      const gain = (middle / Math.max(value, 1)) ** MATCH;
      return Math.min(Math.max(gain, 1 / MOST), MOST);
    });
  const [leftGains, rightGains] = [gains(left, right), gains(right, left)];
  for (let index = 0; index < pixels.length; index += 4) {
    const side = (index / 4) % width < half ? leftGains : rightGains;
    for (let channel = 0; channel < 3; channel += 1) {
      pixels[index + channel] = (pixels[index + channel] ?? 0) * (side[channel] ?? 1);
    }
  }
}

/** Every eighth pixel each way is plenty for an average. */
const STRIDE = 8;

function averageOf(pixels: Uint8ClampedArray, width: number, from: number, to: number): number[] {
  const sums = [0, 0, 0];
  let seen = 0;
  const height = pixels.length / 4 / width;
  for (let y = 0; y < height; y += STRIDE) {
    for (let x = from; x < to; x += STRIDE) {
      const index = (y * width + x) * 4;
      for (const channel of [0, 1, 2]) {
        sums[channel] = (sums[channel] ?? 0) + (pixels[index + channel] ?? 0);
      }
      seen += 1;
    }
  }
  return sums.map((sum) => sum / Math.max(seen, 1));
}
