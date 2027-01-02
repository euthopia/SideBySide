import { RETAKES_PER_SLOT, SEATS, type Seat } from "../../booth/vocabulary.ts";
import { accept, reject, type TransitionContext, type TransitionResult } from "../events.ts";
import type { RoomState } from "../state.ts";
import { bothConnected, withSeat } from "./people.ts";
import { openShot } from "./shooting.ts";
import { withSlot } from "./slots.ts";

export function retake(
  state: RoomState,
  seat: Seat,
  index: number,
  context: TransitionContext,
): TransitionResult {
  const slot = state.slots[index];
  if (!slot?.kept || slot.challenger || !bothConnected(state)) return reject("not-ready");
  if (slot.retakesUsed >= RETAKES_PER_SLOT) return reject("no-retakes-left");
  return accept({ ...openShot(state, index, context), lastMove: { by: seat, what: "retake" } });
}

/** A photo is replaced only when both prefer the new one. One "keep the old one" settles it. */
export function judgeRetake(
  state: RoomState,
  seat: Seat,
  verdict: { slot: number; takeId: string; accept: boolean },
): TransitionResult {
  const slot = state.slots[verdict.slot];
  if (!slot?.challenger || slot.challenger.id !== verdict.takeId) return reject("stale");
  const settled = { challenger: null, challengerVotes: [] };
  if (!verdict.accept) {
    const kept = withSlot(state, verdict.slot, settled);
    return accept({ ...kept, lastMove: { by: seat, what: "kept-earlier" } });
  }

  const challengerVotes = withSeat(slot.challengerVotes, seat);
  if (challengerVotes === slot.challengerVotes) return accept(state);
  const isUnanimous = challengerVotes.length === SEATS.length;
  return accept(
    withSlot(
      state,
      verdict.slot,
      isUnanimous ? { ...settled, kept: slot.challenger } : { challengerVotes },
    ),
  );
}

export function continueToDecorate(state: RoomState): TransitionResult {
  const isSettled = state.slots.every((slot) => slot.kept && !slot.challenger);
  if (!isSettled) return reject("not-ready");
  return accept({ ...state, phase: "decorating", notice: null, lastMove: null });
}
