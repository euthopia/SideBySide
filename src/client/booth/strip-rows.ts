import type { StripRow } from "./contracts.ts";

/** Every picture on a strip, from the top. Photos never change, so the same ones are the same strip. */
export const photosIn = (rows: readonly StripRow[]): Blob[] =>
  rows.flatMap((row) => (row.kind === "split" ? [row.left, row.right] : [row.photo]));

export function hasSamePhotos(a: readonly StripRow[], b: readonly StripRow[]): boolean {
  const others = photosIn(b);
  const photos = photosIn(a);
  return photos.length === others.length && photos.every((photo, index) => photo === others[index]);
}
