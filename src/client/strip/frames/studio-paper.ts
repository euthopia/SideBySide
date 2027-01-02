import { createCanvas, isolated, type Pen } from "../canvas.ts";
import { paintCentredFooter } from "../footer.ts";
import type { Point, PrintLayout, Proportions } from "../geometry.ts";
import { drawLines } from "../lettering.ts";
import type { FramePainter } from "./painter.ts";
import type { Ink, Shape, StudioPaper } from "./studio-papers.ts";

/** Room for the paper's name above the photos. Four photos still make a strip of 1:3. */
const TITLED: Proportions = { margin: 108, top: 180, gap: 36, footer: 360 };
/** The kit is drawn 300 units wide, and a print is 1080. */
const UNIT = 3.6;
const TILE = 24;
const KEYLINE_OFFSET = 8;
/** The card in the footer. Its edge stays clear of the heart on the cut of a double sheet. */
const MOTIF_ROOM = 62;
const CARD = { inset: 92, top: 48, bottom: 40, radius: 40 };

/** A paper from the Studio collection: a pattern, a name on a label, and a motif beside every photo. */
export function studioPaper(design: StudioPaper): FramePainter {
  const { title, paper, ink, accent, lettering } = design;
  const size = lettering === "pop" ? 64 : 92;
  const colour = (name: Ink): string =>
    name === "paper" ? paper : name === "ink" ? ink : name === "accent" ? accent : name;

  const paintShapes = (pen: Pen, shapes: readonly Shape[]) => {
    for (const { d, fill, stroke, width = 1 } of shapes) {
      const path = new Path2D(d);
      if (fill) {
        pen.fillStyle = colour(fill);
        pen.fill(path);
      }
      if (stroke) {
        pen.strokeStyle = colour(stroke);
        pen.lineWidth = width;
        pen.stroke(path);
      }
    }
  };
  const paintMotif = (pen: Pen, at: Point, scale: number) =>
    isolated(pen, () => {
      pen.translate(at.x, at.y);
      pen.scale(UNIT * scale, UNIT * scale);
      paintShapes(pen, design.motif);
    });

  /**
   * The tile is drawn once at the size it will have in dots, and repeated. So no join can show, and it is
   * as sharp as everything else however large the print is.
   */
  const paintPattern = (pen: Pen, { width, height }: PrintLayout) => {
    const sharpness = pen.getTransform().a;
    const size = Math.round(TILE * UNIT * sharpness);
    const tile = createCanvas(size, size);
    tile.pen.scale(size / TILE, size / TILE);
    paintShapes(tile.pen, design.tile);
    const pattern = pen.createPattern(tile.canvas, "repeat");
    if (!pattern) return;
    pattern.setTransform(new DOMMatrix().scale((TILE * UNIT) / size));
    isolated(pen, () => {
      pen.globalAlpha = design.tileOpacity;
      pen.fillStyle = pattern;
      pen.fillRect(0, 0, width, height);
    });
  };

  const paintTitle = (pen: Pen, { seamX }: PrintLayout) => {
    const middle = TITLED.top / 2;
    pen.fillStyle = paper;
    pen.beginPath();
    pen.roundRect(seamX - 378, middle - 62, 756, 124, 62);
    pen.fill();
    const [line] = drawLines(
      pen,
      [
        {
          text: title,
          font: lettering === "pop" ? "pop" : "wordmark",
          size,
          colour: ink,
          leading: size,
        },
      ],
      { x: seamX, middle, align: "centre" },
    );
    if (!line) return;
    paintMotif(pen, { x: line.left - 62, y: middle }, 0.86);
    paintMotif(pen, { x: line.right + 62, y: middle }, 0.86);
  };

  return {
    paper,
    seam: paper,
    accent: ink,
    photoRadius: 2,
    proportions: TITLED,

    paintGround(pen, layout) {
      pen.fillStyle = paper;
      pen.fillRect(0, 0, layout.width, layout.height);
      paintPattern(pen, layout);
      paintTitle(pen, layout);
      for (const photo of layout.photos) {
        pen.fillStyle = paper;
        pen.strokeStyle = ink;
        pen.lineWidth = 4;
        pen.beginPath();
        pen.rect(
          photo.x - KEYLINE_OFFSET,
          photo.y - KEYLINE_OFFSET,
          photo.width + 2 * KEYLINE_OFFSET,
          photo.height + 2 * KEYLINE_OFFSET,
        );
        pen.fill();
        pen.stroke();
        const y = photo.y + photo.height / 2;
        paintMotif(pen, { x: (layout.margin - KEYLINE_OFFSET) / 2, y }, 0.84);
        paintMotif(pen, { x: layout.width - (layout.margin - KEYLINE_OFFSET) / 2, y }, 0.84);
      }
    },

    paintFooter(pen, layout, caption) {
      const { footer } = layout;
      const { inset, top, bottom, radius } = CARD;
      pen.fillStyle = paper;
      pen.strokeStyle = ink;
      pen.lineWidth = 3;
      pen.beginPath();
      pen.roundRect(
        inset,
        footer.y + top,
        footer.width - 2 * inset,
        footer.height - top - bottom,
        radius,
      );
      pen.fill();
      pen.stroke();
      const wordmark = paintCentredFooter(pen, layout, caption, {
        inks: { strong: ink, soft: ink, heart: ink },
        inset: 32,
        wordmarkSize: 90,
      });
      if (!wordmark) return;
      // Level with the wordmark, and never over the edge of the card however much is written on it.
      const y = Math.max(wordmark.baseline - 24, footer.y + top + MOTIF_ROOM);
      paintMotif(pen, { x: wordmark.left - 92, y }, 1.15);
      // The corner on the right is where a "first strip" stamp goes.
      if (!caption.firstStrip) paintMotif(pen, { x: wordmark.right + 92, y }, 1.15);
    },
  };
}
