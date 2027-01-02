import { drawDares } from "@shared/booth/dares.ts";
import { choosePrompts } from "@shared/booth/prompts.ts";
import {
  type CountdownSeconds,
  LOOK_MS,
  type Mood,
  type Pace,
  type PhotoShape,
  PREPARE_MS,
  SHOTS_PER_STRIP,
  SIDES,
  type SoloMood,
  type SoloShots,
} from "@shared/booth/vocabulary.ts";
import type { DrawnDares, SoloLook, SoloSnapshot, Style } from "../booth/contracts.ts";

export type SoloShot = NonNullable<SoloSnapshot["shot"]>;

export type SoloEvent =
  | { readonly type: "set-countdown"; readonly seconds: CountdownSeconds }
  | { readonly type: "set-mood"; readonly mood: SoloMood }
  | { readonly type: "set-group"; readonly group: boolean }
  | { readonly type: "set-shots"; readonly shots: SoloShots }
  | { readonly type: "set-shape"; readonly shape: PhotoShape }
  | { readonly type: "skip-prompt"; readonly slot: number }
  | { readonly type: "start"; readonly pace: Pace }
  | { readonly type: "keep" }
  | { readonly type: "pause" }
  | { readonly type: "captured"; readonly shot: SoloShot; readonly photo: Blob }
  | { readonly type: "add-photos"; readonly photos: readonly Blob[]; readonly shape: PhotoShape }
  | { readonly type: "offer-photo"; readonly slot: number; readonly photo: Blob }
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

export function createSoloState(
  context: SoloContext,
  style: Partial<Style> = {},
  mood: SoloMood = "sweet",
): SoloSnapshot {
  const settings = { countdown: 3, mood, dares: null, group: false } as const;
  return {
    ...settings,
    pace: "step",
    shape: "landscape",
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

/** The same booth, where every photo is a dare. */
export const withDares = (state: SoloSnapshot, dares: DrawnDares): SoloSnapshot => ({
  ...state,
  dares,
  group: dares.company !== "one",
  prompts: dares.hand,
});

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
    case "set-shape":
      return setShape(state, event.shape);
    case "skip-prompt":
      return skipPrompt(state, event.slot, context);
    case "start":
      return state.phase === "framing" && !state.challenger
        ? shootNext({ ...state, pace: event.pace }, context)
        : state;
    case "pause":
      return pause(state);
    case "keep":
      return moveOn(state, context);
    case "captured":
      return state.shot === event.shot ? keepPhoto(state, event, context) : state;
    case "add-photos":
      return addPhotos(setShape(state, event.shape), event.photos);
    case "offer-photo":
      return offerPhoto(state, event);
    case "capture-failed":
      return state.shot === event.shot ? { ...stopShooting(state), captureFailed: true } : state;
    case "retake":
      return retake(state, event.slot, context);
    case "judge-retake":
      return judgeRetake(state, event.accept);
    case "continue-to-decorate":
      return state.challenger ? state : move(state, "review", "decorating");
    case "back-to-review":
      return move(move(state, "finished", "decorating"), "decorating", "review");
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
    check: null,
    challenger: null,
    captureFailed: false,
  }) as const;

/** Nobody loses a photo to a change of mind, so the print is settled before the first one. */
const hasBegun = ({ phase, photos }: SoloSnapshot): boolean =>
  phase !== "framing" || photos.some((photo) => photo !== null);

const setShape = (state: SoloSnapshot, shape: PhotoShape): SoloSnapshot =>
  hasBegun(state) ? state : { ...state, shape };

function setShots(state: SoloSnapshot, shots: SoloShots, context: SoloContext): SoloSnapshot {
  if (hasBegun(state) || shots === state.photos.length) return state;
  const held = state.prompts.slice(0, shots);
  const added = pickPrompts(state, shots - held.length, held, context, held.length);
  const prompts = [...held, ...added];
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
  check: null,
  shot: { slot, fireAt: now + PREPARE_MS + state.countdown * 1000 },
  captureFailed: false,
});

/** With a photo in every slot there is nothing left to line up for. */
const betweenShots = ({ photos }: SoloSnapshot): "review" | "framing" =>
  nextEmptySlot(photos) === null ? "review" : "framing";

const stopShooting = (state: SoloSnapshot): SoloSnapshot =>
  state.phase === "shooting" ? { ...state, phase: betweenShots(state), shot: null } : state;

function keepPhoto(
  state: SoloSnapshot,
  { shot: { slot }, photo }: { shot: SoloShot; photo: Blob },
  { now }: SoloContext,
): SoloSnapshot {
  if (state.photos[slot]) {
    return { ...stopShooting(state), challenger: { slot, photo } };
  }
  const kept = { ...state, photos: state.photos.with(slot, photo), shot: null };
  // The last one is looked at together with the rest.
  if (betweenShots(kept) === "review") return { ...kept, phase: "review" };
  const until = state.pace === "auto" ? now + LOOK_MS : null;
  return { ...kept, phase: "framing", check: { slot, until } };
}

/** Fills what is still empty, in order, and shows the last one as if it had just been taken. */
function addPhotos(state: SoloSnapshot, added: readonly Blob[]): SoloSnapshot {
  if (state.phase !== "framing" || state.challenger) return state;
  const empty = state.photos.flatMap((photo, slot) => (photo ? [] : [slot]));
  const filled = empty.slice(0, added.length);
  const last = filled.at(-1);
  if (last === undefined) return state;
  const photos = state.photos.map((photo, slot) => photo ?? added[empty.indexOf(slot)] ?? null);
  const next = { ...state, photos, captureFailed: false };
  return betweenShots(next) === "review"
    ? { ...next, phase: "review", check: null }
    : { ...next, check: { slot: last, until: null } };
}

/** Somebody's own picture against the one in the same place, to choose between like after a retake. */
function offerPhoto(
  state: SoloSnapshot,
  { slot, photo }: { slot: number; photo: Blob },
): SoloSnapshot {
  const canChoose = state.phase === "review" && !state.challenger && state.photos[slot];
  return canChoose ? { ...state, challenger: { slot, photo } } : state;
}

/** Stops a count, or holds the photo on show. */
const pause = (state: SoloSnapshot): SoloSnapshot =>
  state.check ? { ...state, check: { ...state.check, until: null } } : stopShooting(state);

function moveOn(state: SoloSnapshot, context: SoloContext): SoloSnapshot {
  if (!state.check) return state;
  return state.pace === "auto" ? shootNext(state, context) : { ...state, check: null };
}

function shootNext(state: SoloSnapshot, context: SoloContext): SoloSnapshot {
  const slot = nextEmptySlot(state.photos);
  return slot === null ? state : shoot(state, slot, context);
}

function retake(state: SoloSnapshot, slot: number, context: SoloContext): SoloSnapshot {
  const isOnShow = state.phase === "review" || state.check?.slot === slot;
  const canRetake = isOnShow && !state.challenger;
  return canRetake ? shoot(state, slot, context) : state;
}

function judgeRetake(state: SoloSnapshot, accept: boolean): SoloSnapshot {
  if (!state.challenger) return state;
  const { slot, photo } = state.challenger;
  const photos = accept ? state.photos.with(slot, photo) : state.photos;
  return { ...state, photos, challenger: null };
}

/** Sweet, cool, chaotic, then off guard, and round again for six photos. */
const sideAt = (slot: number): Mood => SIDES[slot % SIDES.length] ?? "sweet";

/** New prompts for `count` slots, beginning at `from`. */
function pickPrompts(
  { mood, group, dares }: Pick<SoloSnapshot, "mood" | "group" | "dares">,
  count: number,
  exclude: readonly string[],
  { random }: SoloContext,
  from = 0,
): string[] {
  if (dares) {
    const { company, dealt } = dares;
    return drawDares({ company, count, exclude: [...dealt, ...exclude], random });
  }
  const audience = group ? "group" : "solo";
  if (mood !== "four-sides") return choosePrompts({ audience, mood, count, exclude, random });
  const picked: string[] = [];
  for (let slot = from; slot < from + count; slot++) {
    const taken = [...exclude, ...picked];
    picked.push(
      ...choosePrompts({ audience, mood: sideAt(slot), count: 1, exclude: taken, random }),
    );
  }
  return picked;
}

/**
 * New prompts for the slots still to be shot; finished photos keep the prompt they were shot with. Drawn
 * dares stay, because they don't come out of a mood.
 */
function withFreshPrompts(
  state: SoloSnapshot,
  change: Partial<Pick<SoloSnapshot, "mood" | "group">>,
  context: SoloContext,
): SoloSnapshot {
  if (state.phase !== "framing" || state.dares) return state;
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
  const [replacement] = pickPrompts(state, 1, state.prompts, context, slot);
  return replacement ? { ...state, prompts: state.prompts.with(slot, replacement) } : state;
}
