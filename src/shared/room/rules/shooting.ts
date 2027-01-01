import { partnerOf, SEATS, type Seat } from "../../booth/vocabulary.ts";
import { accept, reject, type TransitionContext, type TransitionResult } from "../events.ts";
import type { RoomNotice, RoomState, Shot, Take } from "../state.ts";
import { withoutReadiness, withSeat } from "./people.ts";
import { withSlot } from "./slots.ts";

/** Time to hide the controls and strike the pose before the visible countdown begins. */
const POSE_LEAD_MS = 1_800;
export const ACKNOWLEDGE_TIMEOUT_MS = 6_000;
export const CAPTURE_TIMEOUT_MS = 8_000;

export const isBeforeShutter = (shot: Shot, now: number): boolean =>
  shot.fireAt === null || now < shot.fireAt;

/** A shot for a slot that already has a photo is a retake. */
const isRetake = (state: RoomState, shot: Shot): boolean => Boolean(state.slots[shot.slot]?.kept);

export const openShot = (
  state: RoomState,
  slot: number,
  { now, newId }: TransitionContext,
): RoomState => ({
  ...state,
  phase: "shooting",
  notice: null,
  shot: { id: newId(), slot, openedAt: now, acknowledged: [], fireAt: null, captured: [] },
});

/** Steps back to where the shot was started from. Photos already kept are untouched. */
export const discardShot = (state: RoomState, shot: Shot, notice: RoomNotice): RoomState => ({
  ...state,
  phase: isRetake(state, shot) ? "review" : "framing",
  people: withoutReadiness(state.people),
  shot: null,
  notice,
});

export function acknowledgeShot(
  state: RoomState,
  seat: Seat,
  shotId: string,
  { now }: TransitionContext,
): TransitionResult {
  const { shot } = state;
  if (shot?.id !== shotId) return reject("stale");
  const acknowledged = withSeat(shot.acknowledged, seat);
  if (acknowledged === shot.acknowledged) return accept(state);
  const everyoneKnows = acknowledged.length === SEATS.length;
  const fireAt = everyoneKnows ? now + POSE_LEAD_MS + state.countdown * 1_000 : null;
  return accept({ ...state, shot: { ...shot, acknowledged, fireAt } });
}

/** Once the shutter has fired, a late pause must not throw away a photo one phone already has. */
export function pause(state: RoomState, { now }: TransitionContext): TransitionResult {
  const { shot } = state;
  if (!shot || !isBeforeShutter(shot, now)) return reject("stale");
  return accept(discardShot(state, shot, "paused"));
}

export function reportCapture(
  state: RoomState,
  seat: Seat,
  report: { shotId: string; ok: boolean },
  context: TransitionContext,
): TransitionResult {
  const { shot } = state;
  if (shot?.id !== report.shotId) return reject("stale");
  if (!report.ok) return accept(discardShot(state, shot, "capture-failed"));
  if (shot.fireAt === null) return reject("not-ready");
  const captured = withSeat(shot.captured, seat);
  if (captured === shot.captured) return accept(state);
  if (captured.length < SEATS.length) return accept({ ...state, shot: { ...shot, captured } });
  return accept(completeShot(state, shot, context));
}

function completeShot(state: RoomState, shot: Shot, context: TransitionContext): RoomState {
  const take: Take = { id: shot.id, delivered: [] };
  if (isRetake(state, shot)) {
    const retakesUsed = (state.slots[shot.slot]?.retakesUsed ?? 0) + 1;
    const challenged = withSlot(state, shot.slot, { challenger: take, retakesUsed });
    return { ...challenged, phase: "review", shot: null };
  }
  const filled = withSlot(state, shot.slot, { kept: take });
  const nextEmpty = filled.slots.findIndex((slot) => !slot.kept);
  return nextEmpty === -1
    ? { ...filled, phase: "review", shot: null }
    : openShot(filled, nextEmpty, context);
}

export function expireShot(state: RoomState): TransitionResult {
  return accept(state.shot ? discardShot(state, state.shot, "capture-failed") : state);
}

/** The receiver vouches for the half they were sent, so it is their partner's that is delivered. */
export function confirmDelivery(
  state: RoomState,
  receiver: Seat,
  takeId: string,
): TransitionResult {
  const slot = state.slots.findIndex(
    ({ kept, challenger }) => kept?.id === takeId || challenger?.id === takeId,
  );
  const holder = state.slots[slot];
  if (!holder) return reject("stale");
  const role = holder.kept?.id === takeId ? "kept" : "challenger";
  const take = holder[role];
  if (!take) return reject("stale");
  const delivered = withSeat(take.delivered, partnerOf(receiver));
  if (delivered === take.delivered) return accept(state);
  return accept(withSlot(state, slot, { [role]: { ...take, delivered } }));
}
