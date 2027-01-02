import { applyPalette, GIFEncoder, quantize } from "gifenc";

const FRAME_DELAY_MS = 600;
const COLOUR_COUNT = 256;
/** One dot in so many is plenty to know the colours by. Not a divisor of any width, so it wanders. */
const SAMPLE_EVERY = 7;

/** The part of an ImageData that can travel to a worker. */
export interface Still {
  readonly data: Uint8ClampedArray<ArrayBuffer>;
  readonly width: number;
  readonly height: number;
}

/**
 * Encodes stills as a silent loop. They share one palette, so the paper around the photos does not
 * flicker from frame to frame. The film grain already in the photos hides the banding.
 */
export function encodeGif(stills: readonly Still[]): Blob {
  const palette = quantize(sampleOf(stills), COLOUR_COUNT);
  const gif = GIFEncoder();
  for (const [index, { data, width, height }] of stills.entries()) {
    gif.writeFrame(applyPalette(data, palette), width, height, {
      // Written once: later frames fall back to the first, global table.
      ...(index === 0 ? { palette } : {}),
      delay: FRAME_DELAY_MS,
    });
  }
  gif.finish();
  return new Blob([gif.bytes()], { type: "image/gif" });
}

function sampleOf(stills: readonly Still[]): Uint8ClampedArray {
  const dots = stills.flatMap(({ data }) => {
    const all = new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4);
    return all.filter((_, index) => index % SAMPLE_EVERY === 0);
  });
  const sample = new Uint32Array(dots.reduce((sum, { length }) => sum + length, 0));
  let offset = 0;
  for (const some of dots) {
    sample.set(some, offset);
    offset += some.length;
  }
  return new Uint8ClampedArray(sample.buffer);
}
