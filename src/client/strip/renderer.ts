import type { StripContent, StripRenderer } from "../booth/contracts.ts";
import { toJpeg } from "./canvas.ts";
import { type PrintLayout, printLayout, STRIP_LAYOUT } from "./geometry.ts";
import { loadLettering } from "./lettering.ts";
import { developRow } from "./photos.ts";
import { composePrint } from "./print.ts";
import { composeSheet } from "./sheet.ts";

const GIF_WIDTH = 480;

export function createStripRenderer(): StripRenderer {
  return {
    async strip(content) {
      return toJpeg(await printStrip(content));
    },
    async sheet(content) {
      return toJpeg(composeSheet(await printStrip(content), content.frame));
    },
    async gif(content) {
      const [{ encodeGif }, stills] = await Promise.all([import("./gif.ts"), gifStills(content)]);
      return encodeGif(stills);
    },
  };
}

async function printStrip(content: StripContent): Promise<HTMLCanvasElement> {
  const photos = await prepare(content, STRIP_LAYOUT, 1);
  return composePrint(content, STRIP_LAYOUT, photos);
}

/** Each still is the same small card holding one photo. */
async function gifStills(content: StripContent): Promise<ImageData[]> {
  const card = printLayout(1);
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
    Promise.all(content.rows.map((row, index) => developRow(row, size, index))),
    loadLettering(),
  ]);
  return photos;
}
