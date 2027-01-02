import type { StripContent, StripRenderer } from "../booth/contracts.ts";
import { release, toFinalJpeg } from "./canvas.ts";
import { layoutOn, squareOn } from "./frames/index.ts";
import type { PrintLayout } from "./geometry.ts";
import { loadLettering } from "./lettering.ts";
import { printMonth } from "./month.ts";
import { developRow } from "./photos.ts";
import { composePrint } from "./print.ts";
import { DRAFT_SCALE, sharpestScale } from "./scale.ts";
import { composeSheet } from "./sheet.ts";

/** Full HD across, which is what a phone shows when somebody opens it. */
const GIF_WIDTH = 1080;

interface RendererOptions {
  /** A strip, card or square to choose by and not to keep. It has far fewer dots, and is there sooner. */
  readonly isDraft?: boolean;
}

export function createStripRenderer({ isDraft = false }: RendererOptions = {}): StripRenderer {
  const scaleOf = (layout: PrintLayout): number => (isDraft ? DRAFT_SCALE : sharpestScale(layout));
  const print = (content: StripContent, layout = layoutFor(content)) =>
    printRows(content, layout, scaleOf(layout));

  return {
    async strip(content) {
      return toFinalJpeg(await print(content));
    },
    async card(content) {
      return toFinalJpeg(await print({ ...content, rows: content.rows.slice(0, 1) }));
    },
    async sheet(content) {
      const layout = layoutFor(content);
      const scale = sharpestScale(layout, 2);
      const strip = await printRows(content, layout, scale);
      const sheet = composeSheet(strip, content.frame, scale);
      release(strip);
      return toFinalJpeg(sheet);
    },
    async square(content) {
      return toFinalJpeg(await print(content, squareOn(content.frame)));
    },
    async cover(content) {
      const { printCover } = await import("./cover.ts");
      return toFinalJpeg(await printCover(content));
    },
    async postcard(content) {
      const { printPostcard } = await import("./postcard.ts");
      return toFinalJpeg(await printPostcard(content));
    },
    async month(content) {
      return toFinalJpeg(await printMonth(content));
    },
    async gif(content) {
      const [{ encodeGif }, stills] = await Promise.all([import("./gif.ts"), gifStills(content)]);
      return encodeGif(stills);
    },
    async reveal(content) {
      const [{ filmReveal }, { PHOTO }] = await Promise.all([
        import("./reveal/film-reveal.ts"),
        import("./reveal/paint.ts"),
      ]);
      const layout = layoutFor(content);
      const strip = await printRows(content, layout, 1);
      const photos = await developAll(content, PHOTO);
      const film = await filmReveal({ photos, strip, content });
      release(strip, ...photos);
      return film;
    },
  };
}

const layoutFor = ({ frame, rows, shape }: StripContent): PrintLayout =>
  layoutOn(frame, rows.length, shape);

async function printRows(
  content: StripContent,
  layout: PrintLayout,
  scale: number,
): Promise<HTMLCanvasElement> {
  const photos = await prepare(content, layout, scale);
  const print = composePrint(content, layout, photos, scale);
  release(...photos);
  return print;
}

/** Each still is the same card holding one photo. */
async function gifStills(content: StripContent): Promise<ImageData[]> {
  const card = layoutFor({ ...content, rows: content.rows.slice(0, 1) });
  const scale = GIF_WIDTH / card.width;
  const photos = await prepare(content, card, scale);
  const stills = content.rows.map((row, index) => {
    const canvas = composePrint(
      { ...content, rows: [row] },
      card,
      photos.slice(index, index + 1),
      scale,
    );
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("This browser cannot read a 2D canvas");
    const still = pen.getImageData(0, 0, canvas.width, canvas.height);
    release(canvas);
    return still;
  });
  release(...photos);
  return stills;
}

async function prepare(
  content: StripContent,
  { photos: [place] }: PrintLayout,
  scale: number,
): Promise<HTMLCanvasElement[]> {
  if (!place) return [];
  await loadLettering();
  return developAll(content, { width: place.width * scale, height: place.height * scale });
}

/** One after another, because each needs several times its own size in memory while it develops. */
async function developAll(
  content: StripContent,
  size: { readonly width: number; readonly height: number },
): Promise<HTMLCanvasElement[]> {
  const photos: HTMLCanvasElement[] = [];
  for (const [index, row] of content.rows.entries()) {
    photos.push(await developRow(row, size, index, content));
  }
  return photos;
}
