import * as v from "valibot";
import {
  FILM_IDS,
  FRAME_IDS,
  INVITE_CARD_IDS,
  type InviteCardId,
  type Seat,
} from "../booth/vocabulary.ts";
import { ROOM_STEPS } from "../ledger/protocol.ts";
import { type Rejection, roomCommandSchema } from "./commands.ts";
import type { RoomState } from "./state.ts";

/* ------------------------------------------------------------------ HTTP */

export const ROOM_LIFETIME_MS = 24 * 60 * 60 * 1000;
export const MAX_NAME_LENGTH = 24;
/** Ceiling for one relayed half still. Clients aim far lower; see client/camera. */
export const MAX_STILL_BYTES = 1_500_000;
/** Ceiling for one fallback preview image sent over the socket. */
export const MAX_PREVIEW_BYTES = 64_000;

export const nameSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(MAX_NAME_LENGTH),
);

/** POST /api/rooms -> 201 RoomCredentials & InviteDetails */
export const createRoomSchema = v.object({
  hostName: nameSchema,
  card: v.picklist(INVITE_CARD_IDS),
  /** A style the host picked before starting. Both can still change it together. */
  frame: v.exactOptional(v.picklist(FRAME_IDS)),
  film: v.exactOptional(v.picklist(FILM_IDS)),
});
export type CreateRoomRequest = v.InferOutput<typeof createRoomSchema>;

/** Proves who is sitting in a seat. Kept on the device only; never in a URL. */
export interface RoomCredentials {
  readonly roomId: string;
  readonly seatKey: string;
}

export interface InviteDetails {
  /** Opaque. Used in the link /join/:inviteKey. Grants the right to knock, never to enter. */
  readonly inviteKey: string;
  /** Short spoken code such as "MINT 4207", resolving to the same invitation. */
  readonly code: string;
  readonly expiresAt: number;
}
export type CreateRoomResponse = RoomCredentials & InviteDetails;

/** POST /api/rooms/:roomId/invite (Authorization: Bearer seatKey) -> 200 InviteDetails. Revokes the old link and code. */

/** POST /api/invites/lookup -> 200 InviteLookup. Never admits, reserves or consumes anything. */
export const lookupInviteSchema = v.object({
  /** An invite key or a typed short code; the server tells them apart. */
  invite: v.pipe(v.string(), v.trim(), v.minLength(4), v.maxLength(128)),
});
export type InviteLookup =
  | {
      readonly status: "open";
      readonly inviteKey: string;
      readonly hostName: string;
      readonly card: InviteCardId;
      readonly expiresAt: number;
    }
  | { readonly status: "full" }
  /** Expired, revoked, mistyped and unknown are deliberately indistinguishable. */
  | { readonly status: "unavailable" };

/** POST /api/invites/knock -> 200 RoomCredentials, or 409 { error: "full" | "busy" }, 404 { error: "unavailable" } */
export const knockSchema = v.object({
  inviteKey: v.pipe(v.string(), v.minLength(4), v.maxLength(128)),
  name: nameSchema,
});

/**
 * PUT  /api/rooms/:roomId/stills/:takeId (Bearer, image/jpeg) -> 204. Idempotent. Stores this seat's half for the partner.
 * GET  /api/rooms/:roomId/stills/:takeId (Bearer) -> 200 the partner's half, or 404 if not uploaded.
 * The stored copy is deleted when the partner sends `confirm-delivery`, or when the room expires.
 *
 * GET  /api/rooms/:roomId/ice (Bearer) -> 200 { iceServers }
 * POST /api/reports -> 202
 * POST /api/events  -> 202
 * Every error body is { error: string }.
 */

export const REPORT_REASONS = [
  "unwanted-contact",
  "remove-my-photo",
  "inappropriate",
  "other",
] as const;
export const reportSchema = v.object({
  reason: v.picklist(REPORT_REASONS),
  details: v.optional(v.pipe(v.string(), v.maxLength(1000)), ""),
  contact: v.optional(v.pipe(v.string(), v.maxLength(200)), ""),
  invite: v.optional(v.pipe(v.string(), v.maxLength(128)), ""),
});

/** The smallest useful funnel. Names only: no people, cities, codes or room ids. */
export const FUNNEL_EVENTS = [
  "invite_created",
  "invite_opened",
  "camera_ready",
  "camera_failed",
  "guest_knocked",
  "solo_camera_ready",
  "solo_finished",
  "solo_to_invite",
  "saved",
  "share_sheet_opened",
  "days_started",
  "days_joined",
  "day_half_added",
  "day_finished",
] as const;
export const funnelEventSchema = v.object({
  name: v.picklist(FUNNEL_EVENTS),
  mode: v.picklist(["live", "solo", "none"]),
});
export type FunnelEvent = v.InferOutput<typeof funnelEventSchema>;

/** POST /api/rooms/:roomId/steps, sent by a phone whose owner agreed to counting. */
export const roomStepSchema = v.object({ step: v.picklist(ROOM_STEPS) });

/* ------------------------------------------------- WebSocket, /api/rooms/:roomId/socket */

/**
 * The first frame from a client must be `hello`. Text frames are JSON; a binary frame is a fallback
 * preview JPEG, relayed to the partner and never stored. The literal text "ping" is answered "pong".
 */
export const clientMessageSchema = v.variant("type", [
  v.object({ type: v.literal("hello"), seatKey: v.pipe(v.string(), v.maxLength(128)) }),
  v.object({ type: v.literal("command"), command: roomCommandSchema }),
  /** WebRTC offer, answer or candidate, passed to the partner untouched. */
  v.object({ type: v.literal("signal"), data: v.unknown() }),
  v.object({ type: v.literal("clock"), sentAt: v.number() }),
]);
export type ClientMessage = v.InferOutput<typeof clientMessageSchema>;

export type ServerMessage =
  /** You hold a seat. Followed by every later state. */
  | { readonly type: "room"; readonly seat: Seat; readonly state: RoomState }
  /**
   * You are still outside. The only thing a knocking guest ever receives before admission, and sent
   * again when the host comes or goes. Servers before this one don't say whether the host is here.
   */
  | { readonly type: "knocking"; readonly hostHere?: boolean }
  | { readonly type: "signal"; readonly data: unknown }
  | { readonly type: "clock"; readonly sentAt: number; readonly serverTime: number }
  | { readonly type: "rejected"; readonly command: string; readonly reason: Rejection };

/** WebSocket close codes the client turns into plain explanations. */
export const CLOSE_CODES = {
  unauthorized: 4001,
  turnedAway: 4003,
  expired: 4004,
  partnerLeft: 4005,
  replaced: 4006,
  /** It never said who it was, which is no reason to doubt it. It may simply try again. */
  saidNothing: 4008,
  protocolError: 4400,
} as const;
