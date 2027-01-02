import { choosePrompts } from "@shared/booth/prompts.ts";
import {
  type CountdownSeconds,
  type Mood,
  RETAKES_PER_SLOT,
  SHOTS_PER_STRIP,
  type SoloShots,
} from "@shared/booth/vocabulary.ts";
import type { SoloLook, SoloSnapshot, Style } from "../booth/contracts.ts";

/** Time to read the pose prompt before the numbers start. */
const POSE_LEAD_MS = 1800;

export type SoloShot = NonNullable<SoloSnapshot["shot"]>;

export type SoloEvent =
  | { readonly type: "set-countdown"; readonly seconds: CountdownSeconds }
  | { readonly type: "set-mood"; readonly mood: Mood }
  | { readonly type: "set-group"; readonly group: boolean }
  | { readonly type: "set-shots"; readonly shots: SoloShots }
  | { readonly type: "skip-prompt"; readonly slot: number }
  | { readonly type: "start" }
  | { readonly type: "pause" }
  | { readonly type: "captured"; readonly shot: SoloShot; readonly photo: Blob }
  | { readonly type: "capture-failed"; readonly shot: SoloShot }
  | { readonly type: "retake"; readonly slot: number }
  | { readonly type: "judge-retake"; readonly accept: boolean }
  | { readonly type: "continue-to-decorate" }
  | { readonly type: "back-to-review" }
  | { readonly type: "set-look"; readonly change: Partial<SoloLook> }
  | { readonly type: "finish" }
  | { readonly type: "edit-again" }
  | { readonly type: "start-over" };

/** Everything non-deterministic the rules need, supplied by the caller. */
export interface SoloContext {
  readonly now: number;
  /** 0 <= n < 1. */
  readonly random: () => number;
}

export function createSoloState(context: SoloContext, style: Partial<Style> = {}): SoloSnapshot {
  const settings = { countdown: 3, mood: "sweet", group: false } as const;
  return {
    ...settings,
    ...emptyStrip(SHOTS_PER_STRIP),
    prompts: pickPrompts(settings, SHOTS_PER_STRIP, [], context),
    look: {
      frame: "ivory-classic",
      film: "original",
      ...style,
      strength: "full",
      showDate: true,
      city: null,
    },
  };
}

/** Applies one event. An event that makes no sense in the current phase returns the same state. */
export function reduceSolo(
  state: SoloSnapshot,
  event: SoloEvent,
  context: SoloContext,
): SoloSnapshot {
  switch (event.type) {
    case "set-countdown":
      return state.phase === "shooting" ? state : { ...state, countdown: event.seconds };
    case "set-mood":
      return withFreshPrompts(state, { mood: event.mood }, context);
    case "set-group":
      return withFreshPrompts(state, { group: event.group }, context);
    case "set-shots":
      return setShots(state, event.shots, context);
    case "skip-prompt":
      return skipPrompt(state, event.slot, context);
    case "start": {
      const slot = nextEmptySlot(state.photos);
      return state.phase === "framing" && slot !== null ? shoot(state, slot, context) : state;
    }
    case "pause":
      return stopShooting(state);
    case "captured":
      return state.shot === event.shot ? keepPhoto(state, event, context) : state;
    case "capture-failed":
      return state.shot === event.shot ? { ...stopShooting(state), captureFailed: true } : state;
    case "retake":
      return retake(state, event.slot, context);
    case "judge-retake":
      return judgeRetake(state, event.accept);
    case "continue-to-decorate":
      return state.challenger ? state : move(state, "review", "decorating");
    case "back-to-review":
      return move(state, "decorating", "review");
    case "set-look":
      return state.phase === "finished"
        ? state
        : { ...state, look: { ...state.look, ...event.change } };
    case "finish":
      return move(state, "decorating", "finished");
    case "edit-again":
      return move(state, "finished", "decorating");
    case "start-over":
      return {
        ...state,
        ...emptyStrip(state.photos.length),
        prompts: pickPrompts(state, state.photos.length, state.prompts, context),
      };
  }
}

const emptyStrip = (shots: number) =>
  ({
    phase: "framing",
    photos: Array<null>(shots).fill(null),
    shot: null,
    challenger: null,
    retakesUsed: Array<number>(shots).fill(0),
    captureFailed: false,
  }) as const;

/** Nobody loses a photo to a change of mind, so this is settled before the first one. */
function setShots(state: SoloSnapshot, shots: SoloShots, context: SoloContext): SoloSnapshot {
  const hasBegun = state.phase !== "framing" || state.photos.some((photo) => photo !== null);
  if (hasBegun || shots === state.photos.length) return state;
  const added = pickPrompts(state, shots, state.prompts, context);
  const prompts = [...state.prompts, ...added].slice(0, shots);
  return { ...state, ...emptyStrip(shots), prompts };
}

const move = (
  state: SoloSnapshot,
  from: SoloSnapshot["phase"],
  to: SoloSnapshot["phase"],
): SoloSnapshot => (state.phase === from ? { ...state, phase: to } : state);

function nextEmptySlot(photos: SoloSnapshot["photos"]): number | null {
  const slot = photos.indexOf(null);
  return slot === -1 ? null : slot;
}

const shoot = (state: SoloSnapshot, slot: number, { now }: SoloContext): SoloSnapshot => ({
  ...state,
  phase: "shooting",
  shot: { slot, fireAt: now + POSE_LEAD_MS + state.countdown * 1000 },
  captureFailed: false,
});

/** A full strip can only be shooting because of a retake, so it steps back to review. */
function stopShooting(state: SoloSnapshot): SoloSnapshot {
  if (state.phase !== "shooting") return state;
  const phase = nextEmptySlot(state.photos) === null ? "review" : "framing";
  return { ...state, phase, shot: null };
}

function keepPhoto(
  state: SoloSnapshot,
  { shot: { slot }, photo }: { shot: SoloShot; photo: Blob },
  context: SoloContext,
): SoloSnapshot {
  if (state.photos[slot]) {
    const retakesUsed = state.retakesUsed.with(slot, (state.retakesUsed[slot] ?? 0) + 1);
    return { ...state, phase: "review", shot: null, challenger: { slot, photo }, retakesUsed };
  }
  const photos = state.photos.with(slot, photo);
  const next = nextEmptySlot(photos);
  if (next === null) return { ...state, photos, phase: "review", shot: null };
  return shoot({ ...state, photos }, next, context);
}

function retake(state: SoloSnapshot, slot: number, context: SoloContext): SoloSnapshot {
  const hasRetakesLeft = (state.retakesUsed[slot] ?? RETAKES_PER_SLOT) < RETAKES_PER_SLOT;
  const canRetake = state.phase === "review" && !state.challenger && hasRetakesLeft;
  return canRetake ? shoot(state, slot, context) : state;
}

function judgeRetake(state: SoloSnapshot, accept: boolean): SoloSnapshot {
  if (!state.challenger) return state;
  const { slot, photo } = state.challenger;
  const photos = accept ? state.photos.with(slot, photo) : state.photos;
  return { ...state, photos, challenger: null };
}

function pickPrompts(
  { mood, group }: Pick<SoloSnapshot, "mood" | "group">,
  count: number,
  exclude: readonly string[],
  { random }: SoloContext,
): string[] {
  return choosePrompts({ audience: group ? "group" : "solo", mood, count, exclude, random });
}

/** New prompts for the slots still to be shot; finished photos keep the prompt they were shot with. */
function withFreshPrompts(
  state: SoloSnapshot,
  change: Partial<Pick<SoloSnapshot, "mood" | "group">>,
  context: SoloContext,
): SoloSnapshot {
  if (state.phase !== "framing") return state;
  const next = { ...state, ...change };
  const used = state.prompts.filter((_, slot) => state.photos[slot]);
  const fresh = pickPrompts(next, state.photos.length, used, context);
  const prompts = state.prompts.map((prompt, slot) =>
    state.photos[slot] ? prompt : (fresh[slot] ?? prompt),
  );
  return { ...next, prompts };
}

function skipPrompt(state: SoloSnapshot, slot: number, context: SoloContext): SoloSnapshot {
  const canSkip = state.phase === "framing" || state.phase === "review";
  if (!canSkip || state.prompts[slot] === undefined) return state;
  const [replacement] = pickPrompts(state, 1, state.prompts, context);
  return replacement ? { ...state, prompts: state.prompts.with(slot, replacement) } : state;
}
