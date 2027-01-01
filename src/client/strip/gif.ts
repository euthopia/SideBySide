import { applyPalette, GIFEncoder, quantize } from "gifenc";

const FRAME_DELAY_MS = 600;
const COLOUR_COUNT = 256;

/**
 * Encodes stills as a silent loop. They share one palette, so the paper around the photos does not
 * flicker from frame to frame. The film grain already in the photos hides the banding.
 */
export function encodeGif(stills: readonly ImageData[]): Blob {
  const palette = quantize(joinPixels(stills), COLOUR_COUNT);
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

function joinPixels(stills: readonly ImageData[]): Uint8ClampedArray {
  const joined = new Uint8ClampedArray(stills.reduce((sum, { data }) => sum + data.length, 0));
  let offset = 0;
  for (const { data } of stills) {
    joined.set(data, offset);
    offset += data.length;
  }
  return joined;
}
