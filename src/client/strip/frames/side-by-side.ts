import type { Pen } from "../canvas.ts";
import { detailLines, fitParts, linkLine, wordmarkLine } from "../caption.ts";
import { FOOTER_EDGE } from "../footer.ts";
import type { PrintLayout } from "../geometry.ts";
import { drawLines, measureText } from "../lettering.ts";
import { COLOURS } from "../palette.ts";
import { paintFirstStripStamp, STAMP_RADIUS, stampRoom } from "../stamp.ts";
import type { FramePainter } from "./painter.ts";
import { paintPaper } from "./paper.ts";
import { paintPaperPair } from "./paper-pair.ts";

const INKS = { strong: COLOURS.ink, soft: COLOURS.inkSoft, heart: COLOURS.cherry };
/** Half the width kept free around the two figures. */
const PAIR_HALF_WIDTH = 128;
const CITY_WIDTH = 300;
const GROUND_LINE = 144;

/** Blush paper with two cut-paper people who meet at the seam, each beside their own city. */
export const sideBySide: FramePainter = {
  paper: COLOURS.blush,
  seam: COLOURS.blush,
  accent: COLOURS.cherry,
  photoRadius: 14,

  paintGround(pen, layout) {
    paintPaper(pen, layout, COLOURS.blush, COLOURS.cherry);
  },

  paintFooter(pen, layout, caption) {
    const { footer, margin, seamX } = layout;
    const groundY = footer.y + GROUND_LINE;
    paintGroundLine(pen, layout, groundY);
    paintPaperPair(pen, { x: seamX, y: groundY });

    const [leftCity, rightCity, ...others] = caption.places;
    const isPair = leftCity !== undefined && rightCity !== undefined && others.length === 0;
    if (isPair) {
      paintCity(pen, leftCity, (margin + seamX - PAIR_HALF_WIDTH) / 2, groundY);
      paintCity(pen, rightCity, (footer.width - margin + seamX + PAIR_HALF_WIDTH) / 2, groundY);
    }
    const shared = isPair ? { ...caption, places: [] } : caption;
    const stampSpace = stampRoom(caption.firstStrip);
    const textWidth = footer.width - 2 * (margin + stampSpace);
    drawLines(
      pen,
      [
        wordmarkLine(74, INKS.strong, INKS.heart),
        ...detailLines(pen, shared, INKS, textWidth).map((line, index) =>
          index === 0 ? { ...line, leading: 60 } : line,
        ),
        linkLine(INKS.soft, 44),
      ],
      { x: seamX, middle: (groundY + footer.y + footer.height) / 2, align: "centre" },
    );
    if (caption.firstStrip) {
      const x = footer.width - margin - STAMP_RADIUS;
      paintFirstStripStamp(
        pen,
        { x, y: footer.y + footer.height - FOOTER_EDGE - STAMP_RADIUS },
        INKS.heart,
      );
    }
  },
};

function paintCity(pen: Pen, city: string, x: number, groundY: number): void {
  const [fitted] = fitParts([city], 50, CITY_WIDTH, (text, size) =>
    measureText(pen, text, "display", size),
  );
  if (!fitted) return;
  const line = { ...fitted, font: "display", colour: INKS.strong, leading: 0 } as const;
  drawLines(pen, [line], { x, middle: groundY - 36, align: "centre" });
}

function paintGroundLine(pen: Pen, { margin, width }: PrintLayout, y: number): void {
  pen.strokeStyle = COLOURS.cherry;
  pen.lineWidth = 2.5;
  pen.lineCap = "round";
  pen.beginPath();
  pen.moveTo(margin, y);
  pen.bezierCurveTo(width * 0.36, y - 4, width * 0.62, y + 4, width - margin, y);
  pen.stroke();
}
