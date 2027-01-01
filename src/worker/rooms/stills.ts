import type { Seat } from "@shared/booth/vocabulary.ts";
import type { RoomState } from "@shared/room/state.ts";

/**
 * Where a seat's half of a take stands. A half is "awaited" from the moment its shot is announced
 * until the partner confirms it; only then may the room hold a copy.
 */
export function stillStatus(
  state: RoomState,
  takeId: string,
  seat: Seat,
): "unknown" | "awaited" | "delivered" {
  if (state.shot?.id === takeId) return "awaited";
  const take = state.slots
    .flatMap(({ kept, challenger }) => [kept, challenger])
    .find((candidate) => candidate?.id === takeId);
  if (!take) return "unknown";
  return take.delivered.includes(seat) ? "delivered" : "awaited";
}

/** A JPEG starts with an SOI marker followed by the first byte of the next one. */
export const looksLikeJpeg = (bytes: Uint8Array): boolean =>
  bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
