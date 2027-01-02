import * as v from "valibot";
import { phoneKeySchema } from "../access/key.ts";

/**
 * Parties: many phones give finished strips to one organiser. Every strip and every word is locked on
 * the phone that gives it, to a key only the organiser has. The server knows how many, and no more.
 */

const HOUR_MS = 60 * 60 * 1000;
/** Guests may still give this long after the day of the party. */
export const DOOR_STAYS_OPEN_MS = 48 * HOUR_MS;
/** Everything is erased this long after the day of the party. */
export const PARTY_KEPT_MS = 30 * 24 * HOUR_MS;
/** How far ahead somebody can prepare one. Weddings are planned a year and a half before the day. */
export const PLANNED_AHEAD_MS = 550 * 24 * HOUR_MS;

/**
 * Phones, because nobody signs in. All of them giving the most they can, as heavy as it can be, still
 * fits in the 10 GB that one party can hold.
 */
export const MAX_CONTRIBUTORS = 200;
export const MAX_CONTRIBUTIONS_EACH = 4;
/** One strip as sharp as it was printed, with room for a wish. */
export const MAX_SEALED_CONTRIBUTION_BYTES = 9_000_000;
/** One small copy, with the same words. Enough for a wall of them, and for a television. */
export const MAX_SEALED_SMALL_COPY_BYTES = 400_000;

const sealedText = (longest: number) =>
  v.pipe(v.string(), v.regex(/^[\w-]+$/), v.maxLength(longest));

/** What guests may read, such as the name of the party. Sealed with the secret in their link. */
const details = sealedText(1_200);
/** When the day of the party is over where it happens. Milliseconds. */
const endsAt = v.pipe(v.number(), v.integer());

/** POST /api/parties -> 201. Both keys are made by the phone. */
export const createPartySchema = v.object({
  organiserKey: phoneKeySchema,
  guestKey: phoneKeySchema,
  details,
  /** What opens everything, sealed with the secret in the organiser's own link. */
  keyring: sealedText(1_200),
  endsAt,
});
export interface CreatePartyResponse {
  readonly partyId: string;
}

export interface ContributionEntry {
  readonly id: string;
  /** When it arrived. Milliseconds. */
  readonly at: number;
  /** Which phone it came from, counted from 1. So the organiser can remove all of one guest’s. */
  readonly contributor: number;
}

export interface PartyTimes {
  /** False once the organiser closes the door, or it closes by itself. */
  readonly isOpen: boolean;
  readonly closesAt: number;
  readonly erasedAt: number;
}

/** GET /api/parties/:partyId (Bearer either key) -> 200 */
export type PartyView =
  | (PartyTimes & { readonly role: "guest"; readonly details: string })
  | (PartyTimes & {
      readonly role: "organiser";
      readonly details: string;
      readonly keyring: string;
      /** Oldest first. */
      readonly contributions: readonly ContributionEntry[];
      readonly contributors: number;
    });

/** PUT /api/parties/:partyId/door (Bearer organiserKey) -> 204 */
export const doorSchema = v.object({ open: v.boolean() });

/**
 * PUT /api/parties/:partyId/day (Bearer organiserKey) -> 204. The door and the day everything is erased
 * move along with it. A door closed by hand stays closed. 409 when it would keep strips that are already
 * in for longer than their guests were told.
 */
export const moveDaySchema = v.object({ details, endsAt });

/** Says which phone is giving or taking back. Made on the phone, and worth nothing anywhere else. */
export const CONTRIBUTOR_HEADER = "x-contributor-key";

/**
 * PUT    /api/parties/:partyId/contributions/:id  (guest key, and a contributor's) gives one.
 *        Asking again with the same id changes nothing, so a lost answer is no loss.
 * GET    /api/parties/:partyId/contributions/:id  (organiser) a sealed contribution.
 * DELETE /api/parties/:partyId/contributions/:id  the organiser, or the phone that gave it.
 * PUT    /api/parties/:partyId/contributions/:id/small  (the phone that gave it) adds a small copy.
 *        It comes after the strip and apart from it, so that it can never be why giving one failed.
 * GET    /api/parties/:partyId/contributions/:id/small  (organiser) that copy. 404 when there is none.
 * DELETE /api/parties/:partyId                    the organiser erases everything.
 */
