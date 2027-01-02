import { type FrameId, SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import { createCanvas, isolated, type Pen } from "./canvas.ts";
import { FRAME_PAINTERS, layoutOn } from "./frames/index.ts";
import type { Point } from "./geometry.ts";
import { paintSolidHeart } from "./marks.ts";

const HEART_SIZE = 92;
/** Bare paper round the heart. Just inside the margin, so it can never reach a photo or text. */
const CLEARING = 80;
/** Beside the wordmark, on the line where Cherry Crush has a motif, so the clearing lifts it whole. */
const HEART_BELOW_PHOTOS = 144;

/**
 * Two copies of a strip. One heart sits across the cut, so each person's strip keeps half of it on
 * its edge. Everything added here stays in the margins beside the cut.
 */
export function composeSheet(
  strip: HTMLCanvasElement,
  frame: FrameId,
  scale = 1,
): HTMLCanvasElement {
  const { width, height, footer } = layoutOn(frame, SHOTS_PER_STRIP);
  const { paper, accent } = FRAME_PAINTERS[frame];
  const { canvas, pen } = createCanvas(width * 2 * scale, height * scale);
  pen.scale(scale, scale);
  pen.drawImage(strip, 0, 0, width, height);
  pen.drawImage(strip, width, 0, width, height);

  const heart = { x: width, y: footer.y + HEART_BELOW_PHOTOS };
  paintCutGuide(pen, heart, height, accent);
  paintClearing(pen, heart, paper);
  paintSolidHeart(pen, { ...heart, size: HEART_SIZE }, accent);
  return canvas;
}

function paintClearing(pen: Pen, centre: Point, paper: string): void {
  pen.fillStyle = paper;
  pen.beginPath();
  pen.arc(centre.x, centre.y, CLEARING, 0, Math.PI * 2);
  pen.fill();
}

/** Fine dashes along the cut, leaving room for the heart. */
function paintCutGuide(pen: Pen, heart: Point, height: number, colour: string): void {
  isolated(pen, () => {
    pen.strokeStyle = colour;
    pen.globalAlpha = 0.6;
    pen.lineWidth = 2;
    pen.setLineDash([12, 12]);
    pen.beginPath();
    pen.moveTo(heart.x, 0);
    pen.lineTo(heart.x, heart.y - CLEARING);
    pen.moveTo(heart.x, heart.y + CLEARING);
    pen.lineTo(heart.x, height);
    pen.stroke();
  });
}
