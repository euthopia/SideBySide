import type {
  CountdownSeconds,
  FilmId,
  FilmStrength,
  FrameId,
  InviteCardId,
  Mood,
  Pace,
  Seat,
  ShareMedium,
} from "../booth/vocabulary.ts";

/**
 * The single source of truth for a live session. It is pure data, holds no secrets and no media,
 * and is broadcast to both admitted participants exactly as it is stored.
 */
export interface RoomState {
  readonly phase: RoomPhase;
  /** Goes up on every accepted change. Clients ignore a state older than the one they hold. */
  readonly revision: number;
  readonly card: InviteCardId;
  readonly expiresAt: number;
  readonly people: Readonly<Record<Seat, Participant | null>>;
  /** Someone asking to come in. Only ever present while the guest seat is empty. */
  readonly knock: Knock | null;
  readonly countdown: CountdownSeconds;
  readonly mood: Mood;
  /** Secret Pose always goes straight on, because stopping would show what the other one did. */
  readonly pace: Pace;
  /** Secret Pose. The phones hide the other half while shooting, and show all four in review. */
  readonly secret: boolean;
  /** One pose prompt id per slot. */
  readonly prompts: readonly string[];
  readonly slots: readonly Slot[];
  /** The exposure in progress, present only in the "shooting" phase. */
  readonly shot: Shot | null;
  readonly look: Look;
  /** Seats that approved the composition at `compositionRevision`. Any edit empties it. */
  readonly approvals: readonly Seat[];
  readonly compositionRevision: number;
  /** When both reveals start, on the server clock. Set on entering "finished". */
  readonly revealAt: number | null;
  readonly sharing: Readonly<Record<ShareMedium, ShareAgreement>>;
  /** Why the session last stepped back, for a plain explanation on screen. */
  readonly notice: RoomNotice | null;
  /** Left out by rooms opened before there was one. */
  readonly lastMove?: RoomMove | null;
}

export type RoomPhase =
  /** The host is alone; a guest may be knocking. */
  | "waiting"
  /** Both are in and lining up. Shooting starts when both are ready and the host begins. */
  | "framing"
  /** A countdown or exposure is under way. */
  | "shooting"
  /** All four slots are filled. Either person may ask to retake a slot. */
  | "review"
  /** Choosing the frame and labels. Leaves when both approve the same composition. */
  | "decorating"
  /** The strip is agreed. Each person can save; sharing needs both. */
  | "finished";

export interface Participant {
  readonly name: string;
  readonly connected: boolean;
  readonly ready: boolean;
  /** Has yet to put away the photo just taken. Left out by rooms opened before this was known. */
  readonly looking?: boolean;
}

export interface Knock {
  readonly id: string;
  readonly name: string;
}

export interface Slot {
  /** The pair currently kept in this slot. */
  readonly kept: Take | null;
  /** A retake waiting for both people to accept it. `kept` stays until they do. */
  readonly challenger: Take | null;
  /** Seats that prefer the challenger. */
  readonly challengerVotes: readonly Seat[];
  readonly retakesUsed: number;
}

/** A matched pair of stills from one exposure. Halves from different takes are never combined. */
export interface Take {
  readonly id: string;
  /** Seats whose half has been received and stored by the partner. */
  readonly delivered: readonly Seat[];
}

export interface Shot {
  /** Also the id of the resulting take. */
  readonly id: string;
  readonly slot: number;
  /** The last photo opened this one, so people look at that first. */
  readonly follows: boolean;
  /** Server-clock time the shot was proposed. Both phones must acknowledge it soon after. */
  readonly openedAt: number;
  readonly acknowledged: readonly Seat[];
  /** Server-clock time of the shutter. Null until both phones have acknowledged the shot. */
  readonly fireAt: number | null;
  readonly captured: readonly Seat[];
}

export interface Look {
  readonly frame: FrameId;
  readonly film: FilmId;
  readonly strength: FilmStrength;
  readonly showDate: boolean;
  readonly firstStrip: boolean;
  /** City id per seat (see booth/cities.ts), or null when that person keeps it hidden. */
  readonly cities: Readonly<Record<Seat, string | null>>;
}

export type ShareAgreement =
  | { readonly status: "private" }
  | { readonly status: "requested"; readonly by: Seat }
  | { readonly status: "approved" }
  /** Only the person who declined may ask again. */
  | { readonly status: "declined"; readonly by: Seat };

export type RoomNotice = "paused" | "partner-dropped" | "capture-failed";

/** Something one person did that the other one sees happen on their own screen, and who it was. */
export interface RoomMove {
  readonly by: Seat;
  readonly what:
    | "paused"
    /** Asked to take a photo again. `shot` says which. */
    | "retake"
    | "kept-earlier"
    | "back-to-photos"
    /** Changed a strip the other one had already approved. */
    | "changed"
    /** Opened a finished strip again. */
    | "reopened";
}
