import type { FrameId } from "@shared/booth/vocabulary.ts";
import { cherryCrush } from "./cherry-crush.ts";
import { ivoryClassic } from "./ivory-classic.ts";
import { midnightFlash } from "./midnight-flash.ts";
import type { FramePainter } from "./painter.ts";
import { redThread } from "./red-thread.ts";
import { sideBySide } from "./side-by-side.ts";
import { sundayMorning } from "./sunday-morning.ts";

export const FRAME_PAINTERS: Readonly<Record<FrameId, FramePainter>> = {
  "ivory-classic": ivoryClassic,
  "cherry-crush": cherryCrush,
  "sunday-morning": sundayMorning,
  "midnight-flash": midnightFlash,
  "red-thread": redThread,
  "side-by-side": sideBySide,
};
