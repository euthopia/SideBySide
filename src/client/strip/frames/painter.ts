import type { Pen } from "../canvas.ts";
import type { Caption } from "../caption.ts";
import type { PrintLayout, Proportions } from "../geometry.ts";

/**
 * One frame design. The renderer paints the ground, then the photos over it, then the footer
 * clipped to its own area, so no decoration can ever land on a face.
 */
export interface FramePainter {
  readonly paper: string;
  /** The fine line between two halves: pale enough to read as paper showing through. */
  readonly seam: string;
  /** Used for the cut guide and the matching edge on a sheet. */
  readonly accent: string;
  readonly photoRadius: number;
  /** Left out by frames that need no more room than a plain strip has. */
  readonly proportions?: Proportions;
  paintGround(pen: Pen, layout: PrintLayout): void;
  paintFooter(pen: Pen, layout: PrintLayout, caption: Caption): void;
}
