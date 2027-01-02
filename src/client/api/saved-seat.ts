import { SEATS, type Seat } from "@shared/booth/vocabulary.ts";
import type { InviteDetails, RoomCredentials } from "@shared/room/protocol.ts";
import * as v from "valibot";
import { deviceStorage } from "./device-storage.ts";

export type SavedSeat = RoomCredentials & {
  readonly role: Seat;
  readonly expiresAt: number;
  readonly invite?: InviteDetails;
  /** Kept by a guest, who is told nothing by the room until the host lets them in. */
  readonly hostName?: string;
};

const STORAGE_KEY = "side-by-side.seat";

const savedSeatSchema = v.object({
  roomId: v.string(),
  seatKey: v.string(),
  role: v.picklist(SEATS),
  expiresAt: v.number(),
  invite: v.exactOptional(
    v.object({ inviteKey: v.string(), code: v.string(), expiresAt: v.number() }),
  ),
  hostName: v.exactOptional(v.string()),
});
const storedSeatSchema = v.pipe(v.string(), v.parseJson(), savedSeatSchema);

/**
 * An address that brings a seat to another device. The seat goes after the #, which browsers never
 * send to a server, so it can't end up in a log.
 */
export const linkToSeat = (seat: SavedSeat): string =>
  `${window.location.origin}/continue#${encodeURIComponent(JSON.stringify(seat))}`;

export const seatFromLink = (hash: string): SavedSeat | null => parseSeat(decode(hash.slice(1)));

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return "";
  }
}

function parseSeat(text: string | null): SavedSeat | null {
  const seat = v.safeParse(storedSeatSchema, text);
  return seat.success && seat.output.expiresAt > Date.now() ? seat.output : null;
}

/** The seat this device holds, so a reload or reopened browser returns to the same room. */
export const savedSeat = {
  load(): SavedSeat | null {
    return parseSeat(deviceStorage.read(STORAGE_KEY));
  },
  save(seat: SavedSeat): void {
    deviceStorage.write(STORAGE_KEY, JSON.stringify(seat));
  },
  clear(): void {
    deviceStorage.remove(STORAGE_KEY);
  },
  /** One room is over. Another tab may have opened a newer one since, and that seat stays. */
  forget(roomId: string): void {
    if (savedSeat.load()?.roomId === roomId) savedSeat.clear();
  },
};
