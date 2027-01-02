import { FILMS_ON_OFFER, type FilmId } from "@shared/booth/vocabulary.ts";
import left from "../../assets/hero-left.webp";
import right from "../../assets/hero-right.webp";

/** The two rooms as one film sees them. */
export interface Look {
  readonly film: FilmId;
  readonly name: string;
  readonly left: string;
  readonly right: string;
}

export const ORIGINAL_LOOK: Look = { film: "original", name: "Original", left, right };

/** As large as the photos are, so nothing softens when the film changes. */
const SIZE = { width: 1416, height: 1062 } as const;
const developed = new Map<FilmId, Promise<Look>>();

export const filmAfter = (film: FilmId): FilmId =>
  FILMS_ON_OFFER[(FILMS_ON_OFFER.indexOf(film) + 1) % FILMS_ON_OFFER.length] ?? "original";

/** Develops both rooms in a film with the code that prints strips, which loads only now. */
export function lookIn(film: FilmId): Promise<Look> {
  if (film === "original") return Promise.resolve(ORIGINAL_LOOK);
  const known = developed.get(film);
  if (known) return known;
  const look = develop(film);
  developed.set(film, look);
  look.catch(() => developed.delete(film));
  return look;
}

async function develop(film: FilmId): Promise<Look> {
  const [{ developRow, filmDetails }, first, second] = await Promise.all([
    import("../../strip/index.ts"),
    fetchBlob(left),
    fetchBlob(right),
  ]);
  const photo = await developRow({ kind: "split", left: first, right: second }, SIZE, 1, film);
  return {
    film,
    name: filmDetails(film).name,
    left: await halfOf(photo, 0),
    right: await halfOf(photo, SIZE.width / 2),
  };
}

const fetchBlob = async (address: string): Promise<Blob> => (await fetch(address)).blob();

function halfOf(photo: HTMLCanvasElement, from: number): Promise<string> {
  const half = document.createElement("canvas");
  half.width = SIZE.width / 2;
  half.height = SIZE.height;
  half.getContext("2d")?.drawImage(photo, -from, 0);
  return new Promise((resolve, reject) => {
    half.toBlob(
      (blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("No picture"))),
      "image/jpeg",
      0.9,
    );
  });
}
