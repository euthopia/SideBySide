import { findCity } from "@shared/booth/cities.ts";
import { RETAKES_PER_SLOT, SIDES } from "@shared/booth/vocabulary.ts";
import type { SoloSnapshot, StripContent } from "../../booth/contracts.ts";
import { formatPrintDate } from "../booth/print-date.ts";
import type { SlotPhoto } from "../booth/stages/ShotRow.tsx";

/** What the solo stages need to know, read from the session's snapshot. */

export const wholePhoto = (photo: Blob): SlotPhoto => ({ kind: "full", photo });

export const soloSlotPhotos = (photos: SoloSnapshot["photos"]): SlotPhoto[] =>
  photos.map((photo) => (photo ? wholePhoto(photo) : "empty"));

export const soloRetakesLeft = (snapshot: SoloSnapshot): number[] =>
  snapshot.retakesUsed.map((used) => RETAKES_PER_SLOT - used);

/** The slot being shot, or the next one without a photo. */
export const soloCurrentSlot = ({ shot, photos }: SoloSnapshot): number =>
  Math.max(shot?.slot ?? photos.indexOf(null), 0);

/** Null until all the photos are taken. */
export function soloStripContent({ photos, look }: SoloSnapshot): StripContent | null {
  const taken = photos.filter((photo) => photo !== null);
  if (taken.length < photos.length) return null;
  const city = look.city === null ? null : findCity(look.city);
  return {
    frame: look.frame,
    film: look.film,
    strength: look.strength,
    rows: taken.map((photo) => ({ kind: "full", photo })),
    date: look.showDate ? formatPrintDate(new Date()) : null,
    places: city ? [city.name] : [],
    distance: null,
    firstStrip: false,
  };
}

const SIDE_NAMES: Readonly<Record<(typeof SIDES)[number], string>> = {
  sweet: "Sweet",
  cool: "Cool",
  chaotic: "Chaotic",
  nostalgic: "Off guard",
};

/** Which side of somebody a photo is of, when that is what they are taking. */
export function sideOf({ mood }: Pick<SoloSnapshot, "mood">, slot: number): string | null {
  const side = SIDES[slot % SIDES.length];
  return mood === "four-sides" && side ? SIDE_NAMES[side] : null;
}

export const coverWords = (mood: SoloSnapshot["mood"], photos: number): string[] =>
  Array.from({ length: photos }, (_, slot) => sideOf({ mood }, slot) ?? "");
