import * as v from "valibot";
import {
  COUNTDOWN_SECONDS,
  FILM_IDS,
  FILM_STRENGTHS,
  FRAME_IDS,
  MOODS,
  PACES,
  SHARE_MEDIA,
  SHOTS_PER_STRIP,
} from "../booth/vocabulary.ts";

/**
 * Everything a participant can ask the room to do. Commands name the thing they act on (a shot, a
 * take, a composition revision), so one that arrives late is recognised as stale and rejected.
 */
const id = v.pipe(v.string(), v.minLength(1), v.maxLength(64));
const slotIndex = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(SHOTS_PER_STRIP - 1));

export const roomCommandSchema = v.variant("type", [
  // Host only
  v.object({ type: v.literal("admit"), knockId: id }),
  v.object({ type: v.literal("turn-away"), knockId: id }),
  v.object({ type: v.literal("set-countdown"), seconds: v.picklist(COUNTDOWN_SECONDS) }),
  v.object({ type: v.literal("set-pace"), pace: v.picklist(PACES) }),
  v.object({ type: v.literal("set-mood"), mood: v.picklist(MOODS) }),
  /** Secret Pose: nobody sees the other half until all four are taken. */
  v.object({ type: v.literal("set-secret"), secret: v.boolean() }),
  v.object({ type: v.literal("start") }),
  v.object({ type: v.literal("set-frame"), frame: v.picklist(FRAME_IDS) }),
  v.object({ type: v.literal("set-film"), film: v.picklist(FILM_IDS) }),
  v.object({ type: v.literal("set-strength"), strength: v.picklist(FILM_STRENGTHS) }),
  v.object({ type: v.literal("set-date"), shown: v.boolean() }),
  v.object({ type: v.literal("set-first-strip"), shown: v.boolean() }),

  // Framing and shooting
  v.object({ type: v.literal("set-ready"), ready: v.boolean() }),
  /**
   * This person has looked at the photo just taken. Only for a room that says they are `looking`,
   * because one from before this command closes the connection of whoever sends it.
   */
  v.object({ type: v.literal("done-looking") }),
  v.object({ type: v.literal("skip-prompt"), slot: slotIndex }),
  v.object({ type: v.literal("acknowledge-shot"), shotId: id }),
  v.object({ type: v.literal("pause") }),
  v.object({ type: v.literal("report-capture"), shotId: id, ok: v.boolean() }),
  /** Sent by the receiver once the partner's half is stored and readable on this device. */
  v.object({ type: v.literal("confirm-delivery"), takeId: id }),

  // Review
  v.object({ type: v.literal("retake"), slot: slotIndex }),
  v.object({ type: v.literal("judge-retake"), slot: slotIndex, takeId: id, accept: v.boolean() }),
  v.object({ type: v.literal("continue-to-decorate") }),

  // Decorating
  v.object({ type: v.literal("set-city"), city: v.nullable(id) }),
  v.object({ type: v.literal("back-to-review") }),
  v.object({
    type: v.literal("approve-composition"),
    compositionRevision: v.pipe(v.number(), v.integer()),
  }),

  // Finished
  v.object({ type: v.literal("edit-again") }),
  v.object({ type: v.literal("request-sharing"), medium: v.picklist(SHARE_MEDIA) }),
  v.object({
    type: v.literal("answer-sharing"),
    medium: v.picklist(SHARE_MEDIA),
    approve: v.boolean(),
  }),
  /** "Just for us": withdraws every sharing agreement. Available to either person. */
  v.object({ type: v.literal("keep-private") }),

  v.object({ type: v.literal("leave") }),
]);

export type RoomCommand = v.InferOutput<typeof roomCommandSchema>;
export type RoomCommandType = RoomCommand["type"];

export type Rejection =
  /** Only the host, or only the other person, may do this. */
  | "not-allowed"
  /** The room is not in a phase where this makes sense. */
  | "wrong-phase"
  /** Refers to a shot, take, knock or composition that has been superseded. */
  | "stale"
  | "no-retakes-left"
  | "not-ready";
