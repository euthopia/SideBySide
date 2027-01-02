import { SEATS, type Seat } from "../../booth/vocabulary.ts";
import { accept, reject, type TransitionContext, type TransitionResult } from "../events.ts";
import type { Look, RoomPhase, RoomState } from "../state.ts";
import { bothConnected, withSeat } from "./people.ts";

/** Long enough for both phones to hear about the agreement before the printer starts. */
const REVEAL_LEAD_MS = 1_500;

export const ALL_PRIVATE: RoomState["sharing"] = {
  strip: { status: "private" },
  gif: { status: "private" },
  reveal: { status: "private" },
};

/** Approval is for one exact composition, so reopening or changing it starts approval over. */
const reopen = (state: RoomState, phase: RoomPhase): RoomState => ({
  ...state,
  phase,
  approvals: [],
  compositionRevision: state.compositionRevision + 1,
});

export function changeLook(
  state: RoomState,
  change: Partial<Omit<Look, "cities">>,
): TransitionResult {
  const look = { ...state.look, ...change };
  const isSame =
    look.frame === state.look.frame &&
    look.film === state.look.film &&
    look.strength === state.look.strength &&
    look.showDate === state.look.showDate &&
    look.firstStrip === state.look.firstStrip;
  return accept(isSame ? state : { ...reopen(state, "decorating"), look });
}

export function setCity(state: RoomState, seat: Seat, city: string | null): TransitionResult {
  if (state.look.cities[seat] === city) return accept(state);
  const look = { ...state.look, cities: { ...state.look.cities, [seat]: city } };
  return accept({ ...reopen(state, "decorating"), look });
}

/** Both phones must hold all eight halves first, or someone would be approving a strip with gaps. */
export function approveComposition(
  state: RoomState,
  seat: Seat,
  compositionRevision: number,
  { now }: TransitionContext,
): TransitionResult {
  if (compositionRevision !== state.compositionRevision) return reject("stale");
  const isDelivered = state.slots.every(({ kept }) => kept?.delivered.length === SEATS.length);
  if (!isDelivered) return reject("not-ready");
  const approvals = withSeat(state.approvals, seat);
  if (approvals === state.approvals) return accept(state);
  if (approvals.length < SEATS.length) return accept({ ...state, approvals });
  return accept({ ...state, approvals, phase: "finished", revealAt: now + REVEAL_LEAD_MS });
}

export const backToReview = (state: RoomState): TransitionResult => accept(reopen(state, "review"));

/**
 * What was agreed about sharing was agreed for the strip as it looked then. It takes two to approve a
 * new one, so nobody can take the finished one apart while the other is away.
 */
export const editAgain = (state: RoomState): TransitionResult =>
  bothConnected(state)
    ? accept({ ...reopen(state, "decorating"), revealAt: null, sharing: ALL_PRIVATE })
    : reject("not-ready");
