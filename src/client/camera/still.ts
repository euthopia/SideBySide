import { centreCrop } from "./crop.ts";

/** It is developed and saved once more later, so nothing may be lost here that anyone could see. */
const JPEG_QUALITY = 0.95;

/** As tall as any strip prints a photo. A smaller camera gives what it has. */
export const SHARP_HEIGHT = 1440;
/** For a photo that never has to be sent, and may fill the front of a magazine. */
export const LARGEST_HEIGHT = 1920;

export interface StillSource {
  readonly image: CanvasImageSource;
  readonly width: number;
  readonly height: number;
  readonly mirrored: boolean;
}

/** A centre-cropped JPEG of whatever the source shows at this moment, turned as it was previewed. */
export function takeStill(
  { image, width, height, mirrored }: StillSource,
  crop: { aspect: number; height: number },
): Promise<Blob> {
  const { source, output } = centreCrop({ width, height }, crop);
  const canvas = document.createElement("canvas");
  canvas.width = output.width;
  canvas.height = output.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas is available");

  if (mirrored) {
    context.translate(output.width, 0);
    context.scale(-1, 1);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    output.width,
    output.height,
  );
  return encodeJpeg(canvas).finally(() => {
    // Safari keeps a canvas in memory until it gets round to collecting it, and one is made for every photo.
    canvas.width = 0;
    canvas.height = 0;
  });
}

function encodeJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The still could not be encoded"))),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}
