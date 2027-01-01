import type { FrameId } from "@shared/booth/vocabulary.ts";
import { useEffect, useRef } from "react";
import type { Pen } from "./canvas.ts";
import { FRAME_PAINTERS } from "./frames/index.ts";
import { centreCrop, type Rect, STRIP_LAYOUT, splitAtSeam } from "./geometry.ts";
import { loadLettering } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { paintPrint, paintSeam } from "./print.ts";

/** Twice the size each is shown at, for sharp screens: small in the chooser, larger with photos in it. */
const CHOOSER_WIDTH = 160;
const DISPLAY_WIDTH = 360;
const EMPTY_CAPTION = { places: [], distance: null, date: null, firstStrip: false };

interface FrameSwatchProps {
  readonly frame: FrameId;
  /** Addresses of two halves to show in it. Without them, plain shapes stand in. */
  readonly stills?: { readonly left: string; readonly right: string };
  readonly className?: string | undefined;
}

/**
 * A thumbnail painted by the frame's own painter, so it cannot drift from the print. Size it with
 * CSS; it keeps the strip's 1:3 shape. It has no text of its own: label it with `frameDetails`.
 */
export function FrameSwatch({ frame, stills, className }: FrameSwatchProps) {
  const width = stills ? DISPLAY_WIDTH : CHOOSER_WIDTH;
  const scale = width / STRIP_LAYOUT.width;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([stills && loadStills(stills), loadLettering()]).then(([images]) => {
      const pen = canvasRef.current?.getContext("2d");
      if (!isCurrent || !pen) return;
      const painter = FRAME_PAINTERS[frame];
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      paintPrint(pen, painter, STRIP_LAYOUT, EMPTY_CAPTION, (photoPen, place) => {
        if (images) paintStills(photoPen, place, images);
        else paintStandIn(photoPen, place);
        paintSeam(photoPen, place, painter.seam);
      });
    });
    return () => {
      isCurrent = false;
    };
  }, [frame, stills, scale]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={width}
      height={STRIP_LAYOUT.height * scale}
    />
  );
}

type Stills = readonly [HTMLImageElement, HTMLImageElement];

async function loadStills(stills: { left: string; right: string }): Promise<Stills> {
  const load = async (src: string) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  };
  return Promise.all([load(stills.left), load(stills.right)]);
}

function paintStills(pen: Pen, place: Rect, images: Stills): void {
  const { left, right } = splitAtSeam(place);
  for (const [image, half] of [
    [images[0], left],
    [images[1], right],
  ] as const) {
    const crop = centreCrop({ width: image.width, height: image.height }, half.width / half.height);
    pen.drawImage(
      image,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      half.x,
      half.y,
      half.width,
      half.height,
    );
  }
}

/** Two plain head-and-shoulder shapes where the photo will go. */
function paintStandIn(pen: Pen, place: Rect): void {
  const half = place.width / 2;
  for (const [x, wall, person] of [
    [place.x, COLOURS.oatmeal, "#c9ad94"],
    [place.x + half, "#d9cfc6", "#a98f7f"],
  ] as const) {
    pen.fillStyle = wall;
    pen.fillRect(x, place.y, half, place.height);
    pen.fillStyle = person;
    pen.beginPath();
    pen.arc(x + half / 2, place.y + place.height * 0.42, 104, 0, Math.PI * 2);
    pen.fill();
    pen.beginPath();
    pen.ellipse(x + half / 2, place.y + place.height, 178, 210, 0, Math.PI, Math.PI * 2);
    pen.fill();
  }
}
