import { SEATS, type Seat } from "@shared/booth/vocabulary.ts";
import type { Rejection } from "@shared/room/commands.ts";
import type { RoomState } from "@shared/room/state.ts";
import {
  nextDeadline,
  type RoomEvent,
  type TransitionContext,
  transition,
} from "@shared/room/transition.ts";
import { isSameHash } from "../secrets.ts";
import type { Connections } from "./connections.ts";
import type { RoomRecord, RoomStore } from "./room-store.ts";

const HELLO_TIMEOUT_MS = 10_000;
/** Long enough to survive a phone locking or a lift; short enough not to block the door. */
const KNOCK_ABSENCE_MS = 20_000;

/**
 * Keeps three things in step: the stored room, the people actually connected, and the alarm for
 * whatever is due next. Every public method stores first, then tells everyone once.
 */
export class RoomSession {
  readonly #storage: DurableObjectStorage;
  readonly #store: RoomStore;
  readonly #connections: Connections;

  constructor(storage: DurableObjectStorage, store: RoomStore, connections: Connections) {
    this.#storage = storage;
    this.#store = store;
    this.#connections = connections;
  }

  /** Puts an event to the rules. Returns why it was refused, or null. */
  dispatch(event: RoomEvent): Promise<Rejection | null> {
    return this.#update(() => {
      const rejection = this.#apply(event);
      if (!rejection) this.#settleApplicant();
      return rejection;
    });
  }

  /** Someone wants to come in. `keyHash` becomes the guest's key if the host admits them. */
  knock(name: string, keyHash: Uint8Array): Promise<Rejection | null> {
    const knockId = crypto.randomUUID();
    return this.#update(() => {
      const rejection = this.#apply({ type: "knocked", knock: { id: knockId, name } });
      if (!rejection) this.#patch({ applicant: { knockId, keyHash, absentSince: Date.now() } });
      return rejection;
    });
  }

  /** Recognises a key and gives its owner their place, taking over from any earlier socket. */
  async welcome(socket: WebSocket, keyHash: Uint8Array): Promise<void> {
    const record = this.#store.record;
    if (!record) return this.#connections.close(socket, "expired");

    const seat = seatHeldBy(record, keyHash);
    if (seat) return this.#takeSeat(socket, seat);

    const { applicant, refusedKeyHash } = record;
    if (refusedKeyHash && isSameHash(refusedKeyHash, keyHash)) {
      return this.#connections.close(socket, "turnedAway");
    }
    if (!applicant || !isSameHash(applicant.keyHash, keyHash)) {
      return this.#connections.close(socket, "unauthorized");
    }
    this.#replace(this.#connections.withKnock(applicant.knockId));
    this.#connections.assign(socket, { at: "knocking", knockId: applicant.knockId });
    this.#patch({ applicant: { ...applicant, absentSince: null } });
    this.#connections.send(socket, { type: "knocking", hostHere: isHostHere(record.state) });
  }

  async #takeSeat(socket: WebSocket, seat: Seat): Promise<void> {
    this.#replace(this.#connections.inSeat(seat));
    this.#connections.assign(socket, { at: "seated", seat });
    const before = this.#store.record?.state;
    await this.#update(() => {
      this.#recordAbsences();
      this.#apply({ type: "connected", seat });
    });
    const state = this.#store.record?.state;
    // A change was broadcast to this socket too; without one it still needs to hear where things are.
    if (state && state === before) this.#connections.send(socket, { type: "room", seat, state });
  }

  #replace(sockets: readonly WebSocket[]): void {
    for (const socket of sockets) this.#connections.close(socket, "replaced");
  }

  noticeAbsences(): Promise<void> {
    return this.#update(() => this.#recordAbsences());
  }

  /** Handles everything that is due except the room's own expiry. */
  async handleDeadlines(): Promise<void> {
    const now = Date.now();
    for (const { socket, standing } of this.#connections.all()) {
      if (standing.at === "door" && now >= standing.since + HELLO_TIMEOUT_MS) {
        this.#connections.close(socket, "saidNothing");
      }
    }
    await this.#update(() => {
      this.#recordAbsences();
      const record = this.#store.record;
      if (!record) return;
      const { applicant, state } = record;
      if (applicant?.absentSince && now >= applicant.absentSince + KNOCK_ABSENCE_MS) {
        this.#apply({ type: "knock-withdrawn", knockId: applicant.knockId });
        this.#patch({ applicant: null });
      }
      if (now >= nextDeadline(state)) this.#apply({ type: "deadline-passed" });
    });
  }

  async scheduleAlarm(): Promise<void> {
    const record = this.#store.record;
    if (!record) return;
    const deadlines = [nextDeadline(record.state)];
    if (record.applicant?.absentSince) {
      deadlines.push(record.applicant.absentSince + KNOCK_ABSENCE_MS);
    }
    for (const { standing } of this.#connections.all()) {
      if (standing.at === "door") deadlines.push(standing.since + HELLO_TIMEOUT_MS);
    }
    await this.#storage.setAlarm(Math.min(...deadlines));
  }

  /** Once a knock is answered, its key either becomes the guest's or stops working. */
  #settleApplicant(): void {
    const record = this.#store.record;
    if (!record?.applicant || record.state.knock) return;
    const { knockId, keyHash } = record.applicant;
    const sockets = this.#connections.withKnock(knockId);

    if (!record.state.people.guest) {
      this.#patch({ applicant: null, refusedKeyHash: keyHash });
      for (const socket of sockets) this.#connections.close(socket, "turnedAway");
      return;
    }
    this.#patch({
      applicant: null,
      seatKeyHashes: { ...record.seatKeyHashes, guest: keyHash },
    });
    for (const socket of sockets) this.#connections.assign(socket, { at: "seated", seat: "guest" });
    if (sockets.length > 0) this.#apply({ type: "connected", seat: "guest" });
  }

  /**
   * Compares who should be here with the sockets that are actually open. Unlike reacting to one
   * socket closing, this also catches sockets lost without a word and ignores replaced ones.
   */
  #recordAbsences(): void {
    const record = this.#store.record;
    if (!record) return;
    for (const seat of SEATS) {
      const isGone = this.#connections.inSeat(seat).length === 0;
      if (isGone && record.state.people[seat]?.connected) {
        this.#apply({ type: "disconnected", seat });
      }
    }
    const { applicant } = record;
    if (applicant?.absentSince === null && !this.#connections.withKnock(applicant.knockId).length) {
      this.#patch({ applicant: { ...applicant, absentSince: Date.now() } });
    }
  }

  /** Runs a change that stores as it goes, then tells everyone once and resets the alarm. */
  async #update<T>(change: () => T): Promise<T> {
    const before = this.#store.record?.state;
    const result = change();
    const after = this.#store.record?.state;
    if (after && after !== before) this.#connections.broadcast(after);
    if (before && after && isHostHere(before) !== isHostHere(after)) {
      this.#connections.tellDoor(isHostHere(after));
    }
    await this.scheduleAlarm();
    return result;
  }

  #apply(event: RoomEvent): Rejection | null {
    const record = this.#store.record;
    if (!record) return "wrong-phase";
    const result = transition(record.state, event, transitionContext());
    if (!result.ok) return result.reason;
    if (result.state !== record.state) this.#patch({ state: result.state });
    return null;
  }

  #patch(change: Partial<RoomRecord>): void {
    const record = this.#store.record;
    if (record) this.#store.save({ ...record, ...change });
  }
}

const isHostHere = ({ people }: RoomState): boolean => people.host?.connected ?? false;

export const transitionContext = (): TransitionContext => ({
  now: Date.now(),
  newId: () => crypto.randomUUID(),
  random: Math.random,
});

export const seatHeldBy = ({ seatKeyHashes }: RoomRecord, keyHash: Uint8Array): Seat | null =>
  SEATS.find((seat) => {
    const held = seatKeyHashes[seat];
    return held !== null && isSameHash(held, keyHash);
  }) ?? null;
