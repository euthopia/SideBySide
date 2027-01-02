import * as v from "valibot";
import { phoneKeySchema } from "../access/key.ts";

/**
 * Finish My Heart: one picture made in turns. The server passes two sealed packets and never holds
 * the key to either. That key travels only in the part of a link that browsers keep to themselves.
 */

export const HEART_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
/** The answer carries both halves. Stays under the 2 MB a Durable Object can keep in one row. */
export const MAX_SEALED_BYTES = 1_900_000;

/** Waiting for someone to open it, opened, sent back, and collected by the person who started it. */
export type HeartStatus = "waiting" | "claimed" | "answered" | "finished";
/** "invited" holds the link and has not accepted it. */
export type HeartRole = "sender" | "invited" | "recipient";

/** POST /api/hearts with a sealed half -> 201 */
export interface CreateHeartResponse {
  readonly heartId: string;
  readonly senderKey: string;
  /** Lets one person accept. Useless afterwards. */
  readonly claimKey: string;
  readonly expiresAt: number;
}

/** GET /api/hearts/:heartId (Authorization: Bearer any of its keys) -> 200 */
export interface HeartView {
  readonly role: HeartRole;
  readonly status: HeartStatus;
  readonly expiresAt: number;
}

/**
 * POST /api/hearts/:heartId/claim (Bearer claimKey) -> 204, or 409 once someone else has it. The
 * phone makes its own key and keeps it first, so asking again after a lost answer works.
 */
export const claimHeartSchema = v.object({
  recipientKey: phoneKeySchema,
});

/**
 * GET    /api/hearts/:heartId/packet  the packet meant for the caller
 * PUT    /api/hearts/:heartId/packet  the recipient's answer; the first half is deleted
 * DELETE /api/hearts/:heartId/packet  the sender has saved the answer; it is deleted
 * DELETE /api/hearts/:heartId         either person, or someone declining, ends it
 */
