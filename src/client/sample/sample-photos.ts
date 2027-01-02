import left from "../assets/hero-left.webp";
import right from "../assets/hero-right.webp";
import { createCanvas, toJpeg } from "../strip/index.ts";

/** One photo of two people, as the two halves a booth would have taken. */
export interface SamplePhoto {
  readonly left: Blob;
  readonly right: Blob;
}

/** A way of looking at the one picture we have, so four photos on a strip are four different ones. */
interface View {
  /** 1 shows all of it. */
  readonly zoom: number;
  /** Which part of the height it is centred on, from 0 to 1. */
  readonly height: number;
  /** Swaps the two of them round. */
  readonly mirrored: boolean;
}

const VIEWS: readonly View[] = [
  { zoom: 1, height: 0.5, mirrored: false },
  { zoom: 1.35, height: 0.36, mirrored: true },
  { zoom: 2.1, height: 0.86, mirrored: false },
  { zoom: 1.12, height: 0.45, mirrored: true },
];

/** Half a 4:3 frame. */
const HALF = { width: 708, height: 1062 } as const;

let photos: Promise<readonly SamplePhoto[]> | null = null;

/** Four photos to try things on before anyone has taken one. Made once. */
export function samplePhotos(): Promise<readonly SamplePhoto[]> {
  photos ??= make();
  photos.catch(() => {
    photos = null;
  });
  return photos;
}

async function make(): Promise<readonly SamplePhoto[]> {
  const [first, second] = await Promise.all([decode(left), decode(right)]);
  return Promise.all(
    VIEWS.map(async (view) => {
      const [onLeft, onRight] = view.mirrored ? [second, first] : [first, second];
      const [leftHalf, rightHalf] = await Promise.all([
        look(onLeft, view, "left"),
        look(onRight, view, "right"),
      ]);
      return { left: leftHalf, right: rightHalf };
    }),
  );
}

const decode = async (address: string): Promise<ImageBitmap> =>
  createImageBitmap(await (await fetch(address)).blob());

/** Crops towards the seam, so the halves still meet however close the view is. */
function look(half: ImageBitmap, { zoom, height, mirrored }: View, side: "left" | "right") {
  const { canvas, pen } = createCanvas(HALF.width, HALF.height);
  const crop = { width: half.width / zoom, height: half.height / zoom };
  const top = (half.height - crop.height) * height;
  // In its own file the seam is on the far side of whoever is usually on the left.
  const seamIsRight = (side === "left") !== mirrored;
  if (mirrored) {
    pen.translate(HALF.width, 0);
    pen.scale(-1, 1);
  }
  pen.drawImage(
    half,
    seamIsRight ? half.width - crop.width : 0,
    top,
    crop.width,
    crop.height,
    0,
    0,
    HALF.width,
    HALF.height,
  );
  return toJpeg(canvas);
}
