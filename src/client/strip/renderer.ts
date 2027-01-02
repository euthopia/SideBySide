import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import type { StripContent, StripRenderer } from "../booth/contracts.ts";
import { toJpeg } from "./canvas.ts";
import { layoutOn, squareOn } from "./frames/index.ts";
import type { PrintLayout } from "./geometry.ts";
import { loadLettering } from "./lettering.ts";
import { printMonth } from "./month.ts";
import { developRow } from "./photos.ts";
import { composePrint } from "./print.ts";
import { composeSheet } from "./sheet.ts";

const GIF_WIDTH = 480;
/** Photos in pairs are half as wide on the page, so those prints are larger to keep them sharp. */
const PAIRS_SCALE = 1.5;

export function createStripRenderer(): StripRenderer {
  return {
    async strip(content) {
      return toJpeg(await printRows(content));
    },
    async card(content) {
      return toJpeg(await printRows({ ...content, rows: content.rows.slice(0, 1) }));
    },
    async sheet(content) {
      return toJpeg(composeSheet(await printRows(content), content.frame));
    },
    async square(content) {
      return toJpeg(await printRows(content, squareOn(content.frame), PAIRS_SCALE));
    },
    async cover(content) {
      const { printCover } = await import("./cover.ts");
      return toJpeg(await printCover(content));
    },
    async postcard(content) {
      const { printPostcard } = await import("./postcard.ts");
      return toJpeg(await printPostcard(content));
    },
    async month(content) {
      return toJpeg(await printMonth(content));
    },
    async gif(content) {
      const [{ encodeGif }, stills] = await Promise.all([import("./gif.ts"), gifStills(content)]);
      return encodeGif(stills);
    },
    async reveal(content) {
      const [{ filmReveal }, { PHOTO }, strip] = await Promise.all([
        import("./reveal/film-reveal.ts"),
        import("./reveal/paint.ts"),
        printRows(content),
      ]);
      const photos = await Promise.all(
        content.rows.map((row, index) => developRow(row, PHOTO, index, content)),
      );
      return filmReveal({ photos, strip, content });
    },
  };
}

async function printRows(
  content: StripContent,
  layout = layoutOn(content.frame, content.rows.length),
  scale = content.rows.length > SHOTS_PER_STRIP ? PAIRS_SCALE : 1,
): Promise<HTMLCanvasElement> {
  return composePrint(content, layout, await prepare(content, layout, scale), scale);
}

/** Each still is the same small card holding one photo. */
async function gifStills(content: StripContent): Promise<ImageData[]> {
  const card = layoutOn(content.frame, 1);
  const scale = GIF_WIDTH / card.width;
  const photos = await prepare(content, card, scale);
  return content.rows.map((row, index) => {
    const canvas = composePrint(
      { ...content, rows: [row] },
      card,
      photos.slice(index, index + 1),
      scale,
    );
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("This browser cannot read a 2D canvas");
    return pen.getImageData(0, 0, canvas.width, canvas.height);
  });
}

async function prepare(
  content: StripContent,
  { photos: [place] }: PrintLayout,
  scale: number,
): Promise<HTMLCanvasElement[]> {
  if (!place) return [];
  const size = { width: place.width * scale, height: place.height * scale };
  const [photos] = await Promise.all([
    Promise.all(content.rows.map((row, index) => developRow(row, size, index, content))),
    loadLettering(),
  ]);
  return photos;
}
