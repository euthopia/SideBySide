import { SEATS, type Seat } from "@shared/booth/vocabulary.ts";
import type { InviteDetails, RoomCredentials } from "@shared/room/protocol.ts";
import * as v from "valibot";
import { deviceStorage } from "./device-storage.ts";

export type SavedSeat = RoomCredentials & {
  readonly role: Seat;
  readonly expiresAt: number;
  readonly invite?: InviteDetails;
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
});
const storedSeatSchema = v.pipe(v.string(), v.parseJson(), savedSeatSchema);

/** The seat this device holds, so a reload or reopened browser returns to the same room. */
export const savedSeat = {
  load(): SavedSeat | null {
    const seat = v.safeParse(storedSeatSchema, deviceStorage.read(STORAGE_KEY));
    return seat.success && seat.output.expiresAt > Date.now() ? seat.output : null;
  },
  save(seat: SavedSeat): void {
    deviceStorage.write(STORAGE_KEY, JSON.stringify(seat));
  },
  clear(): void {
    deviceStorage.remove(STORAGE_KEY);
  },
};
