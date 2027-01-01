import { centreCrop } from "./crop.ts";

const JPEG_QUALITY = 0.92;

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
  return encodeJpeg(canvas);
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
