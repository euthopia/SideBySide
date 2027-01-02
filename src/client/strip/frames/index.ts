import { type FrameId, SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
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

/** Where everything goes on this frame, for any number of photos. */
export const layoutOn = (frame: FrameId, photoCount: number): PrintLayout =>
  (photoCount > SHOTS_PER_STRIP ? pairsLayout : printLayout)(
    photoCount,
    FRAME_PAINTERS[frame].proportions,
  );

/** How many times taller than wide the print is, for keeping its place before it is drawn. */
export function printRatio(frame: FrameId, photoCount: number): number {
  const { width, height } = layoutOn(frame, photoCount);
  return height / width;
}
