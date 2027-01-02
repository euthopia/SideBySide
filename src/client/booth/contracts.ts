/**
 * The seams between the client's modules. Screens depend on these types and never on WebRTC,
 * WebSockets, getUserMedia or canvas directly.
 */
import type {
  Company,
  CountdownSeconds,
  FilmId,
  FilmStrength,
  FrameId,
  Pace,
  PhotoShape,
  Seat,
  SoloMood,
  SoloShots,
} from "@shared/booth/vocabulary.ts";
import type { Rejection, RoomCommand } from "@shared/room/commands.ts";
import type { RoomState } from "@shared/room/state.ts";
import type { Observable } from "./observable.ts";

/* ---------------------------------------------------------------- Camera: client/camera */

export type Facing = "front" | "rear";

export type CameraFault = "denied" | "missing" | "busy" | "insecure" | "unsupported";

export interface Camera {
  readonly stream: MediaStream;
  readonly facing: Facing;
  /**
   * Front cameras are shown mirrored and saved mirrored, so a raised hand stays on the side the
   * person saw it. The seam depends on this being consistent from preview to print.
   */
  readonly mirrored: boolean;
  /** A centre-cropped JPEG still, oriented and mirrored as previewed. */
  capture(crop: { aspect: number; height: number }): Promise<Blob>;
  stop(): void;
}

/* ------------------------------------------------------------- Live session: client/live */

export type LiveEnding =
  | "left"
  | "partner-left"
  | "turned-away"
  | "expired"
  | "unauthorized"
  /** The same seat was opened in another tab. */
  | "replaced";

export type PartnerView =
  | { readonly kind: "none" }
  /** `mirrored` says how to show the raw stream so that it matches the partner's printed half. */
  | { readonly kind: "stream"; readonly stream: MediaStream; readonly mirrored: boolean }
  /** No direct connection: about one still per second, already mirrored as it will print. */
  | { readonly kind: "stills"; readonly url: string };

export type LiveStatus =
  | { readonly kind: "connecting" }
  | { readonly kind: "knocking" }
  | { readonly kind: "online" }
  | { readonly kind: "reconnecting" }
  | { readonly kind: "ended"; readonly because: LiveEnding };

export interface LiveSnapshot {
  readonly status: LiveStatus;
  readonly seat: Seat | null;
  /** The last room state the server confirmed. Kept while reconnecting. */
  readonly room: RoomState | null;
  readonly partner: PartnerView;
  /** Halves held on this device, by take id. A take can be printed once both are present. */
  readonly stills: ReadonlyMap<string, Partial<Readonly<Record<Seat, Blob>>>>;
  /**
   * Takes with a half that will never arrive, because it was delivered to a device this seat was on
   * before. Only taking them again brings them here.
   */
  readonly lost: ReadonlySet<string>;
  readonly lastRejection: { readonly command: string; readonly reason: Rejection } | null;
}

export interface LiveSession extends Observable<LiveSnapshot> {
  send(command: RoomCommand): void;
  /** Current time on the server's clock. Compare with `shot.fireAt` and `revealAt`. */
  serverNow(): number;
  /** Shares this camera with the partner and uses it for every exposure. Replaces any previous one. */
  useCamera(camera: Camera): void;
  /** Ends the session for both people. */
  leave(): void;
  /** Releases resources without leaving; the seat can be resumed later. */
  dispose(): void;
}

/* ------------------------------------------------------------- Solo session: client/solo */

export type SoloPhase = "framing" | "shooting" | "review" | "decorating" | "finished";

/** The cards somebody turned over before they came into the booth. */
export interface DrawnDares {
  readonly company: Company;
  /** In the order they are shot. */
  readonly hand: readonly string[];
  /** Everything that was on the table, so a dare somebody swapped away stays away. */
  readonly dealt: readonly string[];
}

export interface SoloSnapshot {
  readonly phase: SoloPhase;
  readonly countdown: CountdownSeconds;
  readonly mood: SoloMood;
  /** Given when every photo is a dare somebody drew, and not a pose from the mood. */
  readonly dares: DrawnDares | null;
  /** Group prompts are offered only when this is on. */
  readonly group: boolean;
  readonly prompts: readonly string[];
  readonly photos: readonly (Blob | null)[];
  /** The slot being shot and the performance.now() time of its shutter. */
  readonly shot: { readonly slot: number; readonly fireAt: number } | null;
  /** The photo on show between two shots. `until` is when "auto" goes on, or null to wait. */
  readonly check: { readonly slot: number; readonly until: number | null } | null;
  readonly pace: Pace;
  /** A retake waiting to be compared with the kept photo in the same slot. */
  readonly challenger: { readonly slot: number; readonly photo: Blob } | null;
  readonly shape: PhotoShape;
  readonly look: SoloLook;
  readonly captureFailed: boolean;
}

export interface SoloLook {
  readonly frame: FrameId;
  readonly film: FilmId;
  readonly strength: FilmStrength;
  readonly showDate: boolean;
  readonly city: string | null;
}

export interface SoloSession extends Observable<SoloSnapshot> {
  useCamera(camera: Camera): void;
  setCountdown(seconds: CountdownSeconds): void;
  setMood(mood: SoloMood): void;
  setGroup(group: boolean): void;
  /** Only before the first photo. */
  setShots(shots: SoloShots): void;
  /** Only before the first photo. */
  setShape(shape: PhotoShape): void;
  skipPrompt(slot: number): void;
  /**
   * Pictures from this device, for the places still empty, or to choose against the photo in one place.
   * All of them or none: it throws when one can't be opened.
   */
  addPhotos(files: readonly Blob[], slot?: number): Promise<void>;
  /** Shoots the next photo, and the rest after it when the pace is "auto". */
  start(pace: Pace): void;
  /** Stops a count, or keeps the photo on show for as long as somebody wants. */
  pause(): void;
  /** Keeps the photo on show and moves on. */
  keep(): void;
  retake(slot: number): void;
  judgeRetake(accept: boolean): void;
  continueToDecorate(): void;
  backToReview(): void;
  setLook(change: Partial<SoloLook>): void;
  finish(): void;
  editAgain(): void;
  startOver(): void;
  dispose(): void;
}

/* --------------------------------------------------------------------- Strip: client/strip */

/** The two choices that make one strip look unlike another. Safe to pass around: it says nothing about anyone. */
export interface Style {
  readonly film: FilmId;
  readonly frame: FrameId;
}

export type StripRow =
  | { readonly kind: "split"; readonly left: Blob; readonly right: Blob }
  | { readonly kind: "full"; readonly photo: Blob };

/** Everything needed to draw a strip. The same content always draws the same pixels. */
export interface StripContent {
  readonly frame: FrameId;
  readonly film: FilmId;
  /** Left out, the film goes on in full. */
  readonly strength?: FilmStrength;
  readonly rows: readonly StripRow[];
  /** Left out, the photos are landscape. */
  readonly shape?: PhotoShape;
  /** Already formatted for display, e.g. "1 January 2027". Null hides the line. */
  readonly date: string | null;
  /** City names as display text, left to right. Empty hides the line. */
  readonly places: readonly string[];
  /** e.g. "about 10,550 km apart". Null hides the line. */
  readonly distance: string | null;
  readonly firstStrip: boolean;
}

/** Several finished pictures on one sheet, with a title. */
export interface MonthContent {
  readonly title: string;
  readonly rows: readonly StripRow[];
}

/** What makes the front of a magazine out of a strip. */
export interface CoverContent extends StripContent {
  readonly title: string;
  /** Which photo is the front. */
  readonly front: number;
  /** A word for each photo, or none. */
  readonly words: readonly string[];
}

/** One pose in several places. */
export interface PostcardContent extends StripContent {
  /** What each place is called, in the order of the photos. Empty where nobody said. */
  readonly names: readonly string[];
}

export interface StripRenderer {
  /** 2160 x 6480 JPEG for four photos. Six, and portraits, go two to a row, and are shorter and wider. */
  strip(content: StripContent): Promise<Blob>;
  /** One joined picture on a card, 2160 pixels wide. Draws the first row only. */
  card(content: StripContent): Promise<Blob>;
  /** About 3260 x 4890 JPEG: two matching copies with complementary edges and a cut guide. */
  sheet(content: StripContent): Promise<Blob>;
  /** The four photos two by two, 3240 pixels wide. */
  square(content: StripContent): Promise<Blob>;
  /** One photo as the front of a magazine, with the others along the bottom. 2160 x 2880. */
  cover(content: CoverContent): Promise<Blob>;
  /** Up to four photos down an airmail card, 2700 pixels wide. */
  postcard(content: PostcardContent): Promise<Blob>;
  /** Up to 31 pictures on one sheet, up to 2700 pixels wide. */
  month(content: MonthContent): Promise<Blob>;
  /** A silent loop of the four stills inside the chosen frame, 1080 pixels wide. Loaded on demand. */
  gif(content: StripContent): Promise<Blob>;
  /** Eight silent seconds of two rooms becoming one strip, as an upright MP4. Loaded on demand. */
  reveal(content: StripContent): Promise<Blob>;
}
