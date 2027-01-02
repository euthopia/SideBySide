import { describeDistance, findCity } from "@shared/booth/cities.ts";
import { partnerOf, RETAKES_PER_SLOT, type Seat } from "@shared/booth/vocabulary.ts";
import { ROOM_LIFETIME_MS } from "@shared/room/protocol.ts";
import type { RoomNotice, RoomState, Take } from "@shared/room/state.ts";
import type { LiveSnapshot, StripContent, StripRow } from "../../../booth/contracts.ts";
import { formatPrintDate } from "../print-date.ts";
import type { SlotPhoto } from "../stages/ShotRow.tsx";

/** What the live stages need to know, read from the room and the stills this device holds. */

/** A room this device has a seat in. */
export interface SeatedRoom {
  readonly seat: Seat;
  readonly room: RoomState;
  readonly stills: LiveSnapshot["stills"];
  readonly lost: LiveSnapshot["lost"];
}

export const partnerName = ({ room, seat }: SeatedRoom): string =>
  room.people[partnerOf(seat)]?.name ?? "The other person";

/** The slot being shot, or the next one that needs a photo. */
export function currentSlot(room: RoomState): number {
  const next = room.shot?.slot ?? room.slots.findIndex((slot) => !slot.kept);
  return Math.max(next, 0);
}

export const slotPhotos = (seated: SeatedRoom): SlotPhoto[] =>
  seated.room.slots.map((slot) => (slot.kept ? takePhoto(slot.kept, seated) : "empty"));

export function takePhoto(take: Take, { stills, lost }: SeatedRoom): SlotPhoto {
  const halves = stills.get(take.id);
  if (halves?.host && halves.guest) {
    return { kind: "split", left: halves.host, right: halves.guest };
  }
  return lost.has(take.id) ? "lost" : "arriving";
}

export const retakesLeft = (room: RoomState): number[] =>
  room.slots.map((slot) => RETAKES_PER_SLOT - slot.retakesUsed);

/** The strip as both people see it, or null while a half is still missing here. */
export function liveStripContent(seated: SeatedRoom): StripContent | null {
  const rows = slotPhotos(seated).filter((photo): photo is StripRow => typeof photo === "object");
  const { look, slots } = seated.room;
  if (rows.length < slots.length) return null;
  const { host, guest } = look.cities;
  return {
    frame: look.frame,
    film: look.film,
    strength: look.strength,
    rows,
    date: look.showDate ? sessionDate(seated.room) : null,
    places: [host, guest].flatMap((city) => (city === null ? [] : (findCity(city)?.name ?? []))),
    distance: describeDistance(host, guest),
    firstStrip: look.firstStrip,
  };
}

/**
 * Both phones must print the same date whatever their time zones, so it is the day the room was
 * opened in universal time.
 */
const sessionDate = (room: RoomState): string =>
  formatPrintDate(new Date(room.expiresAt - ROOM_LIFETIME_MS), "UTC");

const NOTICES: Readonly<Record<RoomNotice, (partner: string) => string>> = {
  paused: () => "Paused. Your photos so far are kept.",
  "partner-dropped": (partner) =>
    `${partner} lost the connection, so that shot was cancelled. Your photos so far are kept.`,
  "capture-failed": () =>
    "A camera missed that one. Take it again together. It won’t use up a try.",
};

/** Why the booth last stepped back, or null when it hasn't. */
export const noticeText = (seated: SeatedRoom): string | null =>
  seated.room.notice && NOTICES[seated.room.notice](partnerName(seated));

/** Why a photo can't be taken again right now, or null when it can. */
export function retakeBlocked(
  seated: SeatedRoom,
  now: { readonly cameraReady: boolean; readonly partnerHere: boolean },
): string | null {
  if (!now.partnerHere) return `Possible again once ${partnerName(seated)} is back`;
  return now.cameraReady ? null : "Your camera needs to be on for this";
}
