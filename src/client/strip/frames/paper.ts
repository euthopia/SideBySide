import { isolated, type Pen } from "../canvas.ts";
import type { PrintLayout } from "../geometry.ts";
import { seededRandom } from "../random.ts";

/** Flat paper with a few short fibres, just visible enough to stop it reading as a screen colour. */
export function paintPaper(pen: Pen, layout: PrintLayout, paper: string, fibre: string): void {
  pen.fillStyle = paper;
  pen.fillRect(0, 0, layout.width, layout.height);
  const random = seededRandom(77);
  const count = Math.round((layout.width * layout.height) / 2600);
  isolated(pen, () => {
    pen.strokeStyle = fibre;
    pen.lineWidth = 1.2;
    pen.globalAlpha = 0.1;
    for (let index = 0; index < count; index++) {
      const x = random() * layout.width;
      const y = random() * layout.height;
      const angle = random() * Math.PI;
      const length = 4 + random() * 9;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.quadraticCurveTo(
        x + Math.cos(angle + 0.5) * length * 0.6,
        y + Math.sin(angle + 0.5) * length * 0.6,
        x + Math.cos(angle) * length,
        y + Math.sin(angle) * length,
      );
      pen.stroke();
    }
  });
}
