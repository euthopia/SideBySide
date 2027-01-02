import * as v from "valibot";
import { phoneKeySchema } from "../access/key.ts";
import type { Day } from "./calendar.ts";

/**
 * Day by Day: two people add half a photo each, every day they feel like it. Everything they write or
 * photograph is sealed on their phones first. The server knows which days have halves, and no more.
 */

/** How long a photo can be fetched again, for example on a new phone. */
export const HALF_LIFETIME_DAYS = 40;
/** A pair nobody has touched for this long is erased. */
export const IDLE_LIFETIME_DAYS = 90;
export const MAX_SEALED_HALF_BYTES = 900_000;
export const MAX_SEALED_TEXT_LENGTH = 400;

/** The person who started it is always on the left. */
export type DuoSeat = "left" | "right";
export type DuoRole = DuoSeat | "invited";

const sealedText = v.pipe(v.string(), v.regex(/^[\w-]+$/), v.maxLength(MAX_SEALED_TEXT_LENGTH));

/** PUT /api/duos/:duoId/visit -> 204. Where and when they meet next, sealed like everything else. */
export const visitSchema = v.object({ visit: v.nullable(sealedText) });

/** POST /api/duos -> 201 */
export const createDuoSchema = v.object({ name: sealedText });
export interface CreateDuoResponse {
  readonly duoId: string;
  readonly seatKey: string;
  /** Lets one person take the other seat. Useless afterwards. */
  readonly claimKey: string;
}

/** POST /api/duos/:duoId/claim (Bearer claimKey) -> 204, or 409 once someone else has it. */
export const claimDuoSchema = v.object({
  name: sealedText,
  /** Made and kept by the phone first, so asking again after a lost answer works. */
  seatKey: phoneKeySchema,
});

export interface DayEntry {
  readonly day: Day;
  /** Who has added their half. */
  readonly left: boolean;
  readonly right: boolean;
  /** 1 for the first day this pair finished, 2 for the next. Null until both halves are in. */
  readonly ordinal: number | null;
}

/** GET /api/duos/:duoId (Bearer any of its keys) -> 200 */
export interface DuoView {
  readonly role: DuoRole;
  readonly names: { readonly left: string; readonly right: string | null };
  /** Days whose photos can still be fetched, oldest first. Empty for someone not yet in. */
  readonly days: readonly DayEntry[];
  /** Days finished together since the start. Never goes down, whatever they miss. */
  readonly finished: number;
  /** The next time they see each other, sealed. Null until one of them sets it. */
  readonly visit: string | null;
}

/**
 * PUT    /api/duos/:duoId/days/:day        this person's sealed half. Can be replaced until both are in.
 * GET    /api/duos/:duoId/days/:day/:seat  a sealed half. The partner's only once your own is in.
 * DELETE /api/duos/:duoId                  either person ends it and erases everything.
 */
