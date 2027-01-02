import { findCity } from "@shared/booth/cities.ts";
import { dareText } from "@shared/booth/dares.ts";
import { SIDES } from "@shared/booth/vocabulary.ts";
import type { SoloSnapshot, StripContent } from "../../booth/contracts.ts";
import { formatPrintDate } from "../booth/print-date.ts";
import type { SlotPhoto } from "../booth/stages/ShotRow.tsx";

/** What the solo stages need to know, read from the session's snapshot. */

export const wholePhoto = (photo: Blob): SlotPhoto => ({ kind: "full", photo });

export const soloSlotPhotos = (photos: SoloSnapshot["photos"]): SlotPhoto[] =>
  photos.map((photo) => (photo ? wholePhoto(photo) : "empty"));

/** How many photos are still to come. */
export const slotsLeft = ({ photos }: SoloSnapshot): number =>
  photos.filter((photo) => photo === null).length;

/** The slot being shot, or the next one without a photo. */
export const soloCurrentSlot = ({ shot, photos }: SoloSnapshot): number =>
  Math.max(shot?.slot ?? photos.indexOf(null), 0);

/**
 * Whether the outline and the coach have anything to say. Both show one person how to stand, which is no
 * use to a group, and a dare is for people to work out themselves.
 */
export const isGuided = ({ group, dares }: SoloSnapshot): boolean => !group && !dares;

/** What a photo asks for: a pose, or the words of a dare. */
export function askedOf({ dares, prompts }: SoloSnapshot, slot: number) {
  const id = prompts[slot] ?? "";
  return dares ? { words: dareText(id) ?? "" } : { promptId: id };
}

/** What is printed under the photos when they belong to an occasion. */
export interface PrintedCaption {
  readonly title: string;
  readonly date: string | null;
}

/** Null until all the photos are taken. */
export function soloStripContent(
  { photos, look, shape }: SoloSnapshot,
  caption?: PrintedCaption,
): StripContent | null {
  const taken = photos.filter((photo) => photo !== null);
  if (taken.length < photos.length) return null;
  const city = look.city === null ? null : findCity(look.city);
  return {
    frame: look.frame,
    film: look.film,
    strength: look.strength,
    shape,
    rows: taken.map((photo) => ({ kind: "full", photo })),
    ...(caption
      ? { places: [caption.title], date: caption.date }
      : {
          places: city ? [city.name] : [],
          date: look.showDate ? formatPrintDate(new Date()) : null,
        }),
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
