import { fileSafe } from "../api/file-name.ts";
import { toFinalJpeg } from "../strip/index.ts";
import { type CoverColour, drawCover, drawPage, type Paper, type PrintedGift } from "./draw.ts";
import { type PicturePage, pdfOf } from "./pdf.ts";
import { planPages } from "./plan.ts";

export type { CoverColour, PrintedGift } from "./draw.ts";

/** A whole party as one book: a cover, then every strip and everything written with them. */

export const PAPERS = {
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
} as const satisfies Readonly<Record<string, Paper>>;
export type PaperSize = keyof typeof PAPERS;

export const MOST_ON_COVER = 3;
/** In pixels: as wide as the largest strip on any page or cover, at the sharpness of print. */
export const WIDEST_ON_PAGE = 1280;
/** A little under what single prints get. Nobody can tell on paper, and the file is half as big. */
const QUALITY = 0.86;

export interface BookContent {
  readonly title: string;
  readonly facts: readonly string[];
  /** At least one. */
  readonly gifts: readonly PrintedGift[];
  readonly paper: PaperSize;
  readonly colour: CoverColour;
  /** Which strips are on the front, by their place in `gifts`. */
  readonly front: readonly number[];
}

export interface Book {
  /** With the cover. */
  readonly pages: number;
  /** One page as a picture, the cover being 0. */
  page(index: number): Promise<Blob>;
  /** The whole of it as a PDF. Says how many pages are done as it goes. */
  file(onPage: (done: number) => void, signal: AbortSignal): Promise<File>;
}

export function createBook({ title, facts, gifts, paper, colour, front }: BookContent): Book {
  const size = PAPERS[paper];
  const inside = planPages(gifts);

  const draw = (index: number): Promise<HTMLCanvasElement> => {
    const page = inside[index - 1];
    if (page) return drawPage(size, page);
    const strips = front.flatMap((place) => gifts[place]?.strip ?? []);
    return drawCover(size, colour, { title, facts }, strips);
  };
  const print = async (index: number): Promise<PicturePage> => {
    const canvas = await draw(index);
    const { width, height } = canvas;
    return { jpeg: await toFinalJpeg(canvas, QUALITY), width, height };
  };

  return {
    pages: inside.length + 1,
    page: async (index) => (await print(index)).jpeg,
    async file(onPage, signal) {
      const printed: PicturePage[] = [];
      // One at a time, because a phone has room for only so many pages at once.
      for (let index = 0; index <= inside.length; index++) {
        // Somebody changed the cover, and this book is not the one they want any more.
        signal.throwIfAborted();
        printed.push(await print(index));
        onPage(printed.length);
      }
      const pdf = await pdfOf(printed, { title, ...size });
      return new File([pdf], `${fileSafe(title) || "party"}.pdf`, { type: "application/pdf" });
    },
  };
}
