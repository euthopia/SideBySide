import type { InviteCardId, Seat } from "../booth/vocabulary.ts";
import type { Rejection, RoomCommand } from "./commands.ts";
import type { Knock, RoomState } from "./state.ts";

/** Facts the room learns by itself rather than from a participant's command. */
export type RoomFact =
  | { readonly type: "knocked"; readonly knock: Knock }
  | { readonly type: "knock-withdrawn"; readonly knockId: string }
  | { readonly type: "connected"; readonly seat: Seat }
  | { readonly type: "disconnected"; readonly seat: Seat }
  /** The time returned by `nextDeadline` has passed. */
  | { readonly type: "deadline-passed" };

export type RoomEvent = { readonly seat: Seat; readonly command: RoomCommand } | RoomFact;

/** Everything non-deterministic the rules need, supplied by the caller. */
export interface TransitionContext {
  readonly now: number;
  readonly newId: () => string;
  /** 0 <= n < 1, used to shuffle pose prompts. */
  readonly random: () => number;
}

export type TransitionResult =
  | { readonly ok: true; readonly state: RoomState }
  | { readonly ok: false; readonly reason: Rejection };

export declare function createRoomState(
  input: { hostName: string; card: InviteCardId; expiresAt: number },
  context: TransitionContext,
): RoomState;
export declare function transition(
  state: RoomState,
  event: RoomEvent,
  context: TransitionContext,
): TransitionResult;
export declare function nextDeadline(state: RoomState): number | null;
