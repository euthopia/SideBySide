import { type FrameId, SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import { useEffect, useRef } from "react";
import type { Pen } from "./canvas.ts";
import { FRAME_PAINTERS, layoutOn } from "./frames/index.ts";
import { type Rect, STRIP_SIZE } from "./geometry.ts";
import { loadLettering } from "./lettering.ts";
import { COLOURS } from "./palette.ts";
import { paintPrint, paintSeam } from "./print.ts";

/** About three times the size it is shown at, for sharp screens. */
const WIDTH = 160;
const SCALE = WIDTH / STRIP_SIZE.width;
const EMPTY_CAPTION = { places: [], distance: null, date: null, firstStrip: false };

interface FrameSwatchProps {
  readonly frame: FrameId;
  /** One person to a photo, and not two halves. */
  readonly isForOne?: boolean;
  readonly className?: string | undefined;
}

/**
 * A thumbnail painted by the frame's own painter, so it cannot drift from the print. Size it with
 * CSS; it keeps the strip's 1:3 shape. It has no text of its own: label it with `frameDetails`.
 */
export function FrameSwatch({ frame, isForOne = false, className }: FrameSwatchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isCurrent = true;
    loadLettering().then(() => {
      const pen = canvasRef.current?.getContext("2d");
      if (!isCurrent || !pen) return;
      const painter = FRAME_PAINTERS[frame];
      pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      paintPrint(
        pen,
        painter,
        layoutOn(frame, SHOTS_PER_STRIP),
        EMPTY_CAPTION,
        (photoPen, place) => {
          if (isForOne) return paintPerson(photoPen, place, ...PEOPLE[0]);
          const width = place.width / 2;
          paintPerson(photoPen, { ...place, width }, ...PEOPLE[0]);
          paintPerson(photoPen, { ...place, x: place.x + width, width }, ...PEOPLE[1]);
          paintSeam(photoPen, place, painter.seam);
        },
      );
    });
    return () => {
      isCurrent = false;
    };
  }, [frame, isForOne]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      width={WIDTH}
      height={STRIP_SIZE.height * SCALE}
    />
  );
}

/** The wall and the person in front of it, for whoever is on the left and on the right. */
const PEOPLE = [
  [COLOURS.oatmeal, "#c9ad94"],
  ["#d9cfc6", "#a98f7f"],
] as const;

/** A plain head-and-shoulder shape where a photo will go. */
function paintPerson(pen: Pen, { x, y, width, height }: Rect, wall: string, person: string): void {
  const middle = x + width / 2;
  pen.fillStyle = wall;
  pen.fillRect(x, y, width, height);
  pen.fillStyle = person;
  pen.beginPath();
  pen.arc(middle, y + height * 0.42, 104, 0, Math.PI * 2);
  pen.fill();
  pen.beginPath();
  pen.ellipse(middle, y + height, 178, 210, 0, Math.PI, Math.PI * 2);
  pen.fill();
}
