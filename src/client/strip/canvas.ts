export type Pen = CanvasRenderingContext2D;

export interface Canvas {
  readonly canvas: HTMLCanvasElement;
  readonly pen: Pen;
}

export function createCanvas(width: number, height: number): Canvas {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw a 2D canvas");
  pen.imageSmoothingQuality = "high";
  return { canvas, pen };
}

/** Runs some drawing and puts the pen back as it was. */
export function isolated(pen: Pen, draw: () => void): void {
  pen.save();
  draw();
  pen.restore();
}

const JPEG_QUALITY = 0.92;

export function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The print could not be encoded"))),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}
