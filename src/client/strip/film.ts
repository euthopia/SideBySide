import { seededRandom } from "./random.ts";

/** A prime-sized tile, so its repeat never lines up with the photo's own edges. */
const TILE = 251;
const GRAIN_STRENGTH = 4.6;

/** Blacks lift a little, highlights roll off, and blue falls slightly behind red. */
const RED = toneCurve(1.012, 9);
const GREEN = toneCurve(1, 7);
const BLUE = toneCurve(0.972, 7);

function toneCurve(gain: number, lift: number): Float32Array {
  return Float32Array.from({ length: 256 }, (_, value) => {
    const level = value / 255;
    const shoulder = level - 0.045 * level ** 3;
    return lift + shoulder * gain * (255 - lift);
  });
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
export function developFilm(pixels: Uint8ClampedArray, width: number, seed: number): void {
  const tile = grain();
  const offset = Math.floor(seededRandom(seed)() * tile.length);
  for (let index = 0; index < pixels.length; index += 4) {
    const pixel = index / 4;
    const row = Math.floor(pixel / width) % TILE;
    const column = (pixel % width) % TILE;
    const red = RED[pixels[index] ?? 0] ?? 0;
    const green = GREEN[pixels[index + 1] ?? 0] ?? 0;
    const blue = BLUE[pixels[index + 2] ?? 0] ?? 0;
    const light = (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
    const midtone = 0.35 + 2.6 * light * (1 - light);
    const speck = (tile[(row * TILE + column + offset) % tile.length] ?? 0) * GRAIN_STRENGTH;
    pixels[index] = red + speck * midtone;
    pixels[index + 1] = green + speck * midtone;
    pixels[index + 2] = blue + speck * midtone;
  }
}
