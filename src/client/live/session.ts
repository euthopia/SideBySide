import { partnerOf, type Seat } from "@shared/booth/vocabulary.ts";
import type { RoomCommand, RoomCommandType } from "@shared/room/commands.ts";
import {
  MAX_STILL_BYTES,
  type RoomCredentials,
  type ServerMessage,
} from "@shared/room/protocol.ts";
import type { RoomState, Take } from "@shared/room/state.ts";
import { fetchIceServers } from "../api/relay.ts";
import type { Camera, LiveEnding, LiveSession, LiveSnapshot } from "../booth/contracts.ts";
import { Store } from "../booth/observable.ts";
import { jpegWithin } from "../strip/index.ts";
import { RoomSocket } from "./connection/room-socket.ts";
import { ServerClock } from "./connection/server-clock.ts";
import { PartnerFeed } from "./partner/partner-feed.ts";
import { Shutter } from "./shutter.ts";
import { StillCourier } from "./stills/still-courier.ts";
import { StillShelf } from "./stills/still-shelf.ts";

const INITIAL: LiveSnapshot = {
  status: { kind: "connecting" },
  seat: null,
  room: null,
  partner: { kind: "none" },
  stills: new Map(),
  lost: new Set(),
  lastRejection: null,
};

/** Commands the phones send by themselves. A refusal only means the room has moved on. */
const AUTOMATIC: readonly RoomCommandType[] = [
  "acknowledge-shot",
  "report-capture",
  "confirm-delivery",
];

/** Connects one seat's parts: what the room says flows to each, and what they learn flows back. */
export class RoomSession implements LiveSession {
  readonly #store = new Store<LiveSnapshot>(INITIAL);
  readonly #credentials: RoomCredentials;
  readonly #socket: RoomSocket;
  readonly #clock: ServerClock;
  readonly #shelf: StillShelf;
  readonly #courier: StillCourier;
  readonly #shutter: Shutter;
  /** Present only while both people are in the room. */
  #feed: PartnerFeed | null = null;
  #camera: Camera | null = null;
  /** Until this device's own copies are back, missing halves cannot be told from unread ones. */
  #isRestored = false;
  #isClosed = false;

  constructor(credentials: RoomCredentials) {
    this.#credentials = credentials;
    this.#socket = new RoomSocket(credentials, {
      onMessage: (message) => this.#receive(message),
      onPreview: (image) => this.#feed?.receivePreview(image),
      onLost: () => this.#lost(),
      onEnded: (because) => this.#end(because),
    });
    this.#clock = new ServerClock((sentAt) => this.#socket.send({ type: "clock", sentAt }));
    this.#shelf = new StillShelf(credentials.roomId, (stills) => {
      this.#patch({ stills });
      this.#carryStills();
    });
    this.#courier = new StillCourier({
      credentials,
      shelf: this.#shelf,
      channel: () => this.#feed?.stillChannel ?? null,
      confirm: (takeId) => this.#socket.sendCommand({ type: "confirm-delivery", takeId }),
    });
    this.#shutter = new Shutter({
      clock: this.#clock,
      send: (command) => this.#socket.sendCommand(command),
      keep: (takeId, photo) => this.#keepOwnHalf(takeId, photo),
    });
    void this.#restore();
  }

  readonly get = this.#store.get;
  readonly subscribe = this.#store.subscribe;
  readonly serverNow = (): number => this.#clock.now();

  /** Drops a command given while offline, so it cannot surprise anyone when the connection returns. */
  readonly send = (command: RoomCommand): void => {
    if (command.type === "leave") {
      this.leave();
      return;
    }
    if (this.#store.get().lastRejection) this.#patch({ lastRejection: null });
    this.#socket.sendCommand(command);
  };

  readonly useCamera = (camera: Camera): void => {
    if (this.#isClosed) return;
    this.#camera = camera;
    this.#shutter.setCamera(camera);
    this.#feed?.showCamera(camera);
  };

  readonly leave = (): void => {
    if (this.#isClosed) return;
    this.#socket.leave();
    this.#end("left");
  };

  readonly dispose = (): void => {
    if (this.#isClosed) return;
    this.#socket.close();
    this.#closeParts();
    this.#shelf.close();
  };

  #receive(message: ServerMessage): void {
    switch (message.type) {
      case "room":
        this.#enter(message.state, message.seat);
        break;
      case "knocking":
        this.#patch({ status: { kind: "knocking" } });
        break;
      case "signal":
        this.#feed?.receiveSignal(message.data);
        break;
      case "clock":
        this.#clock.receive(message);
        this.#followShot();
        break;
      case "rejected":
        if (!AUTOMATIC.some((type) => type === message.command)) {
          this.#patch({ lastRejection: { command: message.command, reason: message.reason } });
        }
        break;
    }
  }

  #enter(state: RoomState, seat: Seat): void {
    const { room, status } = this.#store.get();
    const isNews = !room || state.revision > room.revision;
    const isArriving = status.kind !== "online";
    if (!isNews && !isArriving) return;

    this.#patch({ status: { kind: "online" }, seat, room: isNews ? state : room });
    if (isArriving) this.#arrive();
    this.#followShot();
    this.#followPartner();
    this.#carryStills();
  }

  /** First entry or a reconnection: anything said around a dropped connection may be lost. */
  #arrive(): void {
    this.#clock.start();
    this.#shutter.reconnected();
    this.#courier.reconnected();
    this.#feed?.describeCamera();
  }

  #lost(): void {
    this.#clock.stop();
    if (this.#store.get().status.kind !== "connecting") {
      this.#patch({ status: { kind: "reconnecting" } });
    }
  }

  #followShot(): void {
    const { room, seat } = this.#store.get();
    if (room && seat) this.#shutter.follow(room.shot, seat);
  }

  #followPartner(): void {
    const { room, seat } = this.#store.get();
    if (!room || !seat) return;
    const partner = room.people[partnerOf(seat)];
    if (!partner) {
      this.#closeFeed();
      return;
    }
    if (!this.#feed) {
      if (!partner.connected) return;
      this.#feed = this.#openFeed(seat);
      if (this.#camera) this.#feed.showCamera(this.#camera);
    }
    this.#feed.setPartnerOnline(partner.connected);
  }

  #openFeed(seat: Seat): PartnerFeed {
    return new PartnerFeed({
      isHost: seat === "host",
      loadIceServers: () => fetchIceServers(this.#credentials),
      sendSignal: (data) => this.#socket.send({ type: "signal", data }),
      sendPreview: (image) => this.#socket.sendPreview(image),
      onView: (partner) => this.#patch({ partner }),
      onStill: (still) => void this.#courier.receive(still),
    });
  }

  #closeFeed(): void {
    this.#feed?.close();
    this.#feed = null;
  }

  #carryStills(): void {
    const { room, seat } = this.#store.get();
    if (!room || !seat || !this.#isRestored || this.#isClosed) return;
    const takes = takesIn(room);
    const known = new Set(takes.map(({ id }) => id));
    if (room.shot) known.add(room.shot.id);
    this.#shelf.keepOnly(known);
    this.#courier.follow(takes, seat);
    this.#noticeLost(takes, seat);
  }

  /** Its own half is stored before the room hears of it, so one that isn't here won't be. */
  #noticeLost(takes: readonly Take[], seat: Seat): void {
    const partner = partnerOf(seat);
    const lost = takes.filter(
      ({ id, delivered }) =>
        !this.#shelf.get(id, seat) ||
        (delivered.includes(partner) && !this.#shelf.get(id, partner)),
    );
    const before = this.#store.get().lost;
    if (lost.length === before.size && lost.every(({ id }) => before.has(id))) return;
    this.#patch({ lost: new Set(lost.map(({ id }) => id)) });
  }

  async #restore(): Promise<void> {
    await this.#shelf.restore();
    this.#isRestored = true;
    this.#carryStills();
  }

  async #keepOwnHalf(takeId: string, photo: Blob): Promise<void> {
    const { seat } = this.#store.get();
    if (!seat) return;
    await this.#shelf.put({ takeId, seat, photo: await jpegWithin(photo, MAX_STILL_BYTES) });
  }

  #end(because: LiveEnding): void {
    this.#closeParts();
    this.#patch({ status: { kind: "ended", because } });
    void this.#forget(because);
  }

  /** The stored halves go with the room, unless another tab has taken over the seat. */
  async #forget(because: LiveEnding): Promise<void> {
    if (because !== "replaced") await this.#shelf.erase();
    this.#shelf.close();
  }

  #closeParts(): void {
    this.#isClosed = true;
    this.#clock.stop();
    this.#shutter.close();
    this.#courier.close();
    this.#closeFeed();
  }

  #patch(change: Partial<LiveSnapshot>): void {
    this.#store.update((snapshot) => ({ ...snapshot, ...change }));
  }
}

const takesIn = ({ slots }: RoomState): Take[] =>
  slots.flatMap(({ kept, challenger }) => [kept, challenger].filter((take) => take !== null));
