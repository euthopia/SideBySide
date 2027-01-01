import { isolated, type Pen } from "../canvas.ts";
import type { Point } from "../geometry.ts";
import { paintSolidHeart } from "../marks.ts";
import { COLOURS } from "../palette.ts";

interface PaperPerson {
  readonly coat: string;
  /** Hair outline around a head centred on (-46, -96) with radius 21. */
  readonly hairPath: string;
}

const COAT =
  "M-58 -76 C-50 -82 -40 -82 -33 -75 C-24 -50 -18 -26 -17 0 L-79 0 C-77 -28 -70 -56 -58 -76 Z";
const ARM = "M-42 -66 C-30 -60 -16 -56 -1 -58";

const LEFT: PaperPerson = {
  coat: COLOURS.cherry,
  hairPath:
    "M-26 -101 C-30 -122 -62 -124 -69 -102 C-74 -86 -72 -74 -66 -68 C-58 -70 -56 -80 -57 -92 C-46 -94 -36 -98 -26 -101 Z",
};
const RIGHT: PaperPerson = {
  coat: COLOURS.cocoa,
  hairPath:
    "M-25 -98 C-24 -116 -40 -122 -52 -119 C-66 -116 -72 -102 -66 -88 C-60 -92 -58 -98 -55 -103 C-45 -98 -34 -97 -25 -98 Z",
};

/** Two cut-paper people on a ground line, holding hands exactly at `feet`'s x. */
export function paintPaperPair(pen: Pen, feet: Point): void {
  isolated(pen, () => {
    pen.translate(feet.x, feet.y);
    paintPerson(pen, LEFT);
    pen.scale(-1, 1);
    paintPerson(pen, RIGHT);
  });
  paintSolidHeart(pen, { x: feet.x, y: feet.y - 92, size: 20, tilt: 0.08 }, COLOURS.cherry);
}

/** Drawn for the left side, reaching right; the other person is the mirror image. */
function paintPerson(pen: Pen, person: PaperPerson): void {
  pen.lineCap = "round";
  pen.lineJoin = "round";
  fillCutPaper(pen, new Path2D(COAT), person.coat);

  const head = new Path2D();
  head.arc(-46, -96, 21, 0, Math.PI * 2);
  fillCutPaper(pen, head, COLOURS.oatmeal);
  pen.fillStyle = COLOURS.ink;
  pen.fill(new Path2D(person.hairPath));
  paintFace(pen);

  pen.strokeStyle = COLOURS.paper;
  pen.lineWidth = 15;
  pen.stroke(new Path2D(ARM));
  pen.strokeStyle = person.coat;
  pen.lineWidth = 11;
  pen.stroke(new Path2D(ARM));
}

/** A closed, smiling eye and a warm cheek, turned towards the other person. */
function paintFace(pen: Pen): void {
  pen.strokeStyle = COLOURS.ink;
  pen.lineWidth = 2;
  pen.stroke(new Path2D("M-41 -92 q4 -4 8 0 M-38 -83 q4 3 8 0"));
  pen.fillStyle = COLOURS.blushDeep;
  pen.beginPath();
  pen.arc(-45, -85, 3.6, 0, Math.PI * 2);
  pen.fill();
}

/** A pale rim around each shape reads as the cut edge of the card. */
function fillCutPaper(pen: Pen, shape: Path2D, colour: string): void {
  pen.strokeStyle = COLOURS.paper;
  pen.lineWidth = 5;
  pen.stroke(shape);
  pen.fillStyle = colour;
  pen.fill(shape);
}
