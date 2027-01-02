import { choosePrompts } from "../../booth/prompts.ts";
import type { CountdownSeconds, Mood, Seat } from "../../booth/vocabulary.ts";
import { accept, reject, type TransitionContext, type TransitionResult } from "../events.ts";
import type { RoomState } from "../state.ts";
import { everyone, withPerson } from "./people.ts";
import { isBeforeShutter, openShot } from "./shooting.ts";

/** The host starts the first photo. After that, each one starts as soon as both are ready. */
export function setReady(
  state: RoomState,
  seat: Seat,
  ready: boolean,
  context: TransitionContext,
): TransitionResult {
  const person = state.people[seat];
  if (!person) return reject("wrong-phase");
  if (person.ready === ready) return accept(state);
  const next = withPerson(state, seat, { ...person, ready, looking: false });
  const hasBegun = state.slots.some((slot) => slot.kept);
  const started = hasBegun ? start(next, context) : reject("not-ready");
  return started.ok ? started : accept(next);
}

export function doneLooking(state: RoomState, seat: Seat): TransitionResult {
  const person = state.people[seat];
  if (!person) return reject("wrong-phase");
  return accept(person.looking ? withPerson(state, seat, { ...person, looking: false }) : state);
}

export const setCountdown = (state: RoomState, countdown: CountdownSeconds): TransitionResult =>
  accept(state.countdown === countdown ? state : { ...state, countdown });

/** Photos already taken keep the prompt they were posed for. */
export function setMood(
  state: RoomState,
  mood: Mood,
  { random }: TransitionContext,
): TransitionResult {
  if (state.mood === mood) return accept(state);
  const isFilled = (slot: number) => Boolean(state.slots[slot]?.kept);
  const dealt = choosePrompts({
    audience: "remote",
    mood,
    count: state.prompts.length,
    exclude: state.prompts.filter((_, slot) => isFilled(slot)),
    random,
  });
  const prompts = state.prompts.map((prompt, slot) =>
    isFilled(slot) ? prompt : (dealt[slot] ?? prompt),
  );
  return accept({ ...state, mood, prompts });
}

/** Replaces the prompt for a slot's next shot: any slot between shots, or the one being shot. */
export function skipPrompt(
  state: RoomState,
  slot: number,
  { now, random }: TransitionContext,
): TransitionResult {
  const { shot } = state;
  if (shot && (shot.slot !== slot || !isBeforeShutter(shot, now))) return reject("stale");
  const [replacement] = choosePrompts({
    audience: "remote",
    mood: state.mood,
    count: 1,
    exclude: state.prompts,
    random,
  });
  if (replacement === undefined) return accept(state);
  return accept({
    ...state,
    prompts: state.prompts.map((prompt, i) => (i === slot ? replacement : prompt)),
  });
}

export function start(state: RoomState, context: TransitionContext): TransitionResult {
  const firstEmpty = state.slots.findIndex((slot) => !slot.kept);
  const canStart = everyone(state.people, (person) => person.ready && person.connected);
  const isDeciding = state.slots.some((slot) => slot.challenger);
  if (!canStart || isDeciding || firstEmpty === -1) return reject("not-ready");
  return accept(openShot(state, firstEmpty, context));
}
