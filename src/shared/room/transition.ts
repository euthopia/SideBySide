import { choosePrompts } from "../booth/prompts.ts";
import { type Seat, SHOTS_PER_STRIP } from "../booth/vocabulary.ts";
import type { RoomCommand, RoomCommandType } from "./commands.ts";
import {
  accept,
  type RoomEvent,
  type RoomFact,
  reject,
  type TransitionContext,
  type TransitionResult,
} from "./events.ts";
import type { CreateRoomRequest } from "./protocol.ts";
import { admit, connect, disconnect, knock, withdrawKnock } from "./rules/admission.ts";
import {
  ALL_PRIVATE,
  approveComposition,
  backToReview,
  changeLook,
  editAgain,
  setCity,
} from "./rules/decorating.ts";
import {
  doneLooking,
  setCountdown,
  setMood,
  setReady,
  skipPrompt,
  start,
} from "./rules/framing.ts";
import { continueToDecorate, judgeRetake, retake } from "./rules/review.ts";
import { answerSharing, keepPrivate, requestSharing } from "./rules/sharing.ts";
import {
  ACKNOWLEDGE_TIMEOUT_MS,
  acknowledgeShot,
  CAPTURE_TIMEOUT_MS,
  confirmDelivery,
  expireShot,
  pause,
  reportCapture,
} from "./rules/shooting.ts";
import { EMPTY_SLOT } from "./rules/slots.ts";
import type { RoomPhase, RoomState } from "./state.ts";

export type { RoomEvent, RoomFact, TransitionContext, TransitionResult } from "./events.ts";

type CommandOf = { [T in RoomCommandType]: Extract<RoomCommand, { type: T }> };

interface Rule<T extends RoomCommandType> {
  readonly hostOnly?: true;
  /** Omitted for commands that name a knock, shot or take: whether it still exists decides. */
  readonly phases?: readonly RoomPhase[];
  readonly apply: (
    state: RoomState,
    command: CommandOf[T],
    seat: Seat,
    context: TransitionContext,
  ) => TransitionResult;
}

/** Who may do what, and when. What each command does lives in rules/. */
const RULES: { readonly [T in RoomCommandType]: Rule<T> } = {
  admit: { hostOnly: true, apply: (state, { knockId }) => admit(state, knockId) },
  "turn-away": { hostOnly: true, apply: (state, { knockId }) => withdrawKnock(state, knockId) },
  "set-countdown": {
    hostOnly: true,
    phases: ["waiting", "framing"],
    apply: (state, { seconds }) => setCountdown(state, seconds),
  },
  "set-secret": {
    hostOnly: true,
    phases: ["framing"],
    apply: (state, { secret }) => accept(state.secret === secret ? state : { ...state, secret }),
  },
  "set-pace": {
    hostOnly: true,
    phases: ["waiting", "framing"],
    apply: (state, { pace }) => accept(state.pace === pace ? state : { ...state, pace }),
  },
  "set-mood": {
    hostOnly: true,
    phases: ["waiting", "framing"],
    apply: (state, { mood }, _seat, context) => setMood(state, mood, context),
  },
  start: {
    hostOnly: true,
    phases: ["framing"],
    apply: (state, _command, _seat, context) => start(state, context),
  },
  "set-frame": {
    hostOnly: true,
    phases: ["decorating"],
    apply: (state, { frame }, seat) => changeLook(state, seat, { frame }),
  },
  "set-film": {
    hostOnly: true,
    phases: ["decorating"],
    apply: (state, { film }, seat) => changeLook(state, seat, { film }),
  },
  "set-strength": {
    hostOnly: true,
    phases: ["decorating"],
    apply: (state, { strength }, seat) => changeLook(state, seat, { strength }),
  },
  "set-date": {
    hostOnly: true,
    phases: ["decorating"],
    apply: (state, { shown }, seat) => changeLook(state, seat, { showDate: shown }),
  },
  "set-first-strip": {
    hostOnly: true,
    phases: ["decorating"],
    apply: (state, { shown }, seat) => changeLook(state, seat, { firstStrip: shown }),
  },

  "set-ready": {
    phases: ["framing"],
    apply: (state, { ready }, seat, context) => setReady(state, seat, ready, context),
  },
  "done-looking": {
    phases: ["framing"],
    apply: (state, _command, seat) => doneLooking(state, seat),
  },
  "skip-prompt": {
    phases: ["framing", "shooting", "review"],
    apply: (state, { slot }, _seat, context) => skipPrompt(state, slot, context),
  },
  "acknowledge-shot": {
    apply: (state, { shotId }, seat, context) => acknowledgeShot(state, seat, shotId, context),
  },
  pause: {
    phases: ["shooting"],
    apply: (state, _command, seat, context) => pause(state, seat, context),
  },
  "report-capture": {
    apply: (state, command, seat, context) => reportCapture(state, seat, command, context),
  },
  "confirm-delivery": {
    apply: (state, { takeId }, seat) => confirmDelivery(state, seat, takeId),
  },

  retake: {
    phases: ["framing", "review"],
    apply: (state, { slot }, seat, context) => retake(state, seat, slot, context),
  },
  "judge-retake": {
    phases: ["framing", "review"],
    apply: (state, command, seat) => judgeRetake(state, seat, command),
  },
  "continue-to-decorate": { phases: ["review"], apply: (state) => continueToDecorate(state) },

  "set-city": {
    phases: ["decorating"],
    apply: (state, { city }, seat) => setCity(state, seat, city),
  },
  "back-to-review": {
    phases: ["decorating"],
    apply: (state, _command, seat) => backToReview(state, seat),
  },
  "approve-composition": {
    phases: ["decorating"],
    apply: (state, { compositionRevision }, seat, context) =>
      approveComposition(state, seat, compositionRevision, context),
  },

  "edit-again": {
    phases: ["finished"],
    apply: (state, _command, seat) => editAgain(state, seat),
  },
  "request-sharing": {
    phases: ["finished"],
    apply: (state, { medium }, seat) => requestSharing(state, seat, medium),
  },
  "answer-sharing": {
    phases: ["finished"],
    apply: (state, command, seat) => answerSharing(state, seat, command),
  },
  "keep-private": {
    phases: ["finished"],
    apply: (state, _command, seat) => keepPrivate(state, seat),
  },

  /** Leaving ends the room rather than changing it, so the room object handles it before here. */
  leave: { apply: () => reject("wrong-phase") },
};

export function createRoomState(
  input: CreateRoomRequest & { readonly expiresAt: number },
  { random }: TransitionContext,
): RoomState {
  const mood = "surprise";
  return {
    phase: "waiting",
    revision: 0,
    card: input.card,
    expiresAt: input.expiresAt,
    people: { host: { name: input.hostName, connected: false, ready: false }, guest: null },
    knock: null,
    countdown: 3,
    mood,
    pace: "step",
    secret: false,
    prompts: choosePrompts({ audience: "remote", mood, count: SHOTS_PER_STRIP, random }),
    slots: Array.from({ length: SHOTS_PER_STRIP }, () => EMPTY_SLOT),
    shot: null,
    look: {
      frame: input.frame ?? "ivory-classic",
      film: input.film ?? "original",
      strength: "full",
      showDate: true,
      firstStrip: false,
      cities: { host: null, guest: null },
    },
    approvals: [],
    compositionRevision: 0,
    revealAt: null,
    sharing: ALL_PRIVATE,
    notice: null,
    lastMove: null,
  };
}

/** An accepted event that changes nothing returns the same state object, with the same revision. */
export function transition(
  state: RoomState,
  event: RoomEvent,
  context: TransitionContext,
): TransitionResult {
  const result =
    "command" in event
      ? applyCommand(event.command.type, event.command, state, event.seat, context)
      : applyFact(state, event);
  if (!result.ok || result.state === state) return result;
  return { ok: true, state: { ...result.state, revision: state.revision + 1 } };
}

function applyCommand<T extends RoomCommandType>(
  type: T,
  command: CommandOf[T],
  state: RoomState,
  seat: Seat,
  context: TransitionContext,
): TransitionResult {
  const rule = RULES[type];
  if (rule.hostOnly && seat !== "host") return reject("not-allowed");
  if (rule.phases && !rule.phases.includes(state.phase)) return reject("wrong-phase");
  return rule.apply(state, command, seat, context);
}

function applyFact(state: RoomState, fact: RoomFact): TransitionResult {
  switch (fact.type) {
    case "knocked":
      return knock(state, fact.knock);
    case "knock-withdrawn":
      return withdrawKnock(state, fact.knockId);
    case "connected":
      return connect(state, fact.seat);
    case "disconnected":
      return disconnect(state, fact.seat);
    case "deadline-passed":
      return expireShot(state);
  }
}

/**
 * When the room must act by itself: to give up on a shot, or to expire. Expiry is not a transition;
 * the room object deletes itself instead.
 */
export function nextDeadline(state: RoomState): number {
  if (!state.shot) return state.expiresAt;
  const shotDeadline =
    state.shot.fireAt === null
      ? state.shot.openedAt + ACKNOWLEDGE_TIMEOUT_MS
      : state.shot.fireAt + CAPTURE_TIMEOUT_MS;
  return Math.min(shotDeadline, state.expiresAt);
}
