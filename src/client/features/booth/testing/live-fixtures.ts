import { partnerOf, SEATS, type Seat } from "@shared/booth/vocabulary.ts";
import type { RoomCommand } from "@shared/room/commands.ts";
import { ROOM_LIFETIME_MS } from "@shared/room/protocol.ts";
import type { RoomState, Slot, Take } from "@shared/room/state.ts";
import type { LiveSession, LiveSnapshot } from "../../../booth/contracts.ts";
import { Store } from "../../../booth/observable.ts";

const OPENED_AT = Date.UTC(2027, 0, 1, 12);

export const aPhoto = (label = "photo"): Blob => new Blob([label], { type: "image/jpeg" });

export const aTake = (id: string): Take => ({ id, delivered: [...SEATS] });

export const anEmptySlot: Slot = {
  kept: null,
  challenger: null,
  challengerVotes: [],
  retakesUsed: 0,
};

const TAKE_IDS = ["take-0", "take-1", "take-2", "take-3"] as const;

/** Four slots that each hold a finished take. */
export const fullSlots = (): Slot[] => TAKE_IDS.map((id) => ({ ...anEmptySlot, kept: aTake(id) }));

/** Mia hosts and Jay has been let in. */
export function aRoom(change: Partial<RoomState> = {}): RoomState {
  return {
    phase: "framing",
    revision: 1,
    card: "classic",
    expiresAt: OPENED_AT + ROOM_LIFETIME_MS,
    people: {
      host: { name: "Mia", connected: true, ready: false },
      guest: { name: "Jay", connected: true, ready: false },
    },
    knock: null,
    countdown: 3,
    pace: "step",
    secret: false,
    mood: "sweet",
    prompts: ["half-a-heart", "tiny-wave", "eyes-closed", "chin-on-palm"],
    slots: TAKE_IDS.map(() => anEmptySlot),
    shot: null,
    look: {
      frame: "ivory-classic",
      film: "original",
      strength: "full",
      showDate: true,
      firstStrip: false,
      cities: { host: null, guest: null },
    },
    approvals: [],
    compositionRevision: 1,
    revealAt: null,
    sharing: {
      strip: { status: "private" },
      gif: { status: "private" },
      reveal: { status: "private" },
    },
    notice: null,
    ...change,
  };
}

/** Both halves of every take, so the strip can be printed here. */
export function stillsFor(
  takeIds: readonly string[] = TAKE_IDS,
  photo: (seat: Seat, takeId: string) => Blob = (seat, takeId) => aPhoto(`${seat} ${takeId}`),
): LiveSnapshot["stills"] {
  return new Map(takeIds.map((id) => [id, { host: photo("host", id), guest: photo("guest", id) }]));
}

export interface FakeLiveSession extends LiveSession {
  /** Everything the screens asked for, in order. */
  readonly sent: readonly RoomCommand[];
  show(change: Partial<LiveSnapshot>): void;
}

/** A session that remembers commands and shows whatever the test tells it to. */
export function aLiveSession(change: Partial<LiveSnapshot> = {}): FakeLiveSession {
  const store = new Store<LiveSnapshot>({
    status: { kind: "online" },
    seat: "host",
    room: aRoom(),
    partner: { kind: "none" },
    stills: new Map(),
    lost: new Set(),
    lastRejection: null,
    ...change,
  });
  const sent: RoomCommand[] = [];
  return {
    get: store.get,
    subscribe: store.subscribe,
    sent,
    show: (next) => store.update((current) => ({ ...current, ...next })),
    send: (command) => void sent.push(command),
    serverNow: () => Date.now(),
    useCamera: () => undefined,
    leave: () =>
      store.update((current) => ({ ...current, status: { kind: "ended", because: "left" } })),
    dispose: () => undefined,
  };
}

/** The people in `room`, with one of them changed. */
export function withPerson(
  room: RoomState,
  seat: Seat,
  change: Partial<NonNullable<RoomState["people"][Seat]>>,
): RoomState["people"] {
  const person = room.people[seat];
  const other = partnerOf(seat);
  const changed = person && { ...person, ...change };
  return seat === "host"
    ? { host: changed, guest: room.people[other] }
    : { host: room.people[other], guest: changed };
}
