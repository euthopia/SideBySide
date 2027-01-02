import {
  type FrameId,
  type PhotoShape,
  SHAPE_ASPECT,
  SHOTS_PER_STRIP,
} from "@shared/booth/vocabulary.ts";
import { type PrintLayout, pairsLayout, printLayout } from "../geometry.ts";
import { cherryCrush } from "./cherry-crush.ts";
import { ivoryClassic } from "./ivory-classic.ts";
import { midnightFlash } from "./midnight-flash.ts";
import type { FramePainter } from "./painter.ts";
import { redThread } from "./red-thread.ts";
import { sideBySide } from "./side-by-side.ts";
import { studioPaper } from "./studio-paper.ts";
import { STUDIO_PAPERS } from "./studio-papers.ts";
import { sundayMorning } from "./sunday-morning.ts";

const studioPainters = Object.fromEntries(
  Object.entries(STUDIO_PAPERS).map(([id, design]) => [id, studioPaper(design)]),
) as Record<keyof typeof STUDIO_PAPERS, FramePainter>;

export const FRAME_PAINTERS: Readonly<Record<FrameId, FramePainter>> = {
  "ivory-classic": ivoryClassic,
  "cherry-crush": cherryCrush,
  "sunday-morning": sundayMorning,
  "midnight-flash": midnightFlash,
  "red-thread": redThread,
  "side-by-side": sideBySide,
  ...studioPainters,
};

/** The square print on this frame. */
export const squareOn = (frame: FrameId): PrintLayout =>
  pairsLayout(SHOTS_PER_STRIP, FRAME_PAINTERS[frame].proportions);

/** Where everything goes on this frame, for any number of photos of either shape. */
export function layoutOn(
  frame: FrameId,
  photoCount: number,
  shape: PhotoShape = "landscape",
): PrintLayout {
  // Four portraits under each other would be a ribbon. Two by two they are close to a 4 by 6 inch print.
  const isPairs = photoCount > (shape === "portrait" ? 1 : SHOTS_PER_STRIP);
  const layOut = isPairs ? pairsLayout : printLayout;
  return layOut(photoCount, FRAME_PAINTERS[frame].proportions, SHAPE_ASPECT[shape]);
}

/** How many times taller than wide the print is, for keeping its place before it is drawn. */
export function printRatio(frame: FrameId, photoCount: number, shape?: PhotoShape): number {
  const { width, height } = layoutOn(frame, photoCount, shape);
  return height / width;
}
