import type { RoomCommand } from "@shared/room/commands.ts";
import {
  CLOSE_CODES,
  type ClientMessage,
  MAX_PREVIEW_BYTES,
  type RoomCredentials,
  type ServerMessage,
} from "@shared/room/protocol.ts";
import type { LiveEnding } from "../../booth/contracts.ts";
import { backoffDelay } from "../timing.ts";

export interface RoomSocketHandlers {
  readonly onMessage: (message: ServerMessage) => void;
  readonly onPreview: (image: Blob) => void;
  /** The connection dropped and is being re-established. */
  readonly onLost: () => void;
  /** The server closed the seat for good. Nothing follows. */
  readonly onEnded: (because: LiveEnding) => void;
}

const PING_EVERY_MS = 15_000;
const PONG_WITHIN_MS = 8_000;
const PONG_WITHIN_AFTER_WAKING_MS = 3_000;
const CONNECT_WITHIN_MS = 10_000;
const RETRY = { first: 500, max: 10_000 };
/** How long to keep trying to tell the server about a goodbye said while offline. */
const FAREWELL_WITHIN_MS = 30_000;

const ENDINGS: Readonly<Record<number, LiveEnding>> = {
  [CLOSE_CODES.unauthorized]: "unauthorized",
  [CLOSE_CODES.turnedAway]: "turned-away",
  [CLOSE_CODES.expired]: "expired",
  [CLOSE_CODES.partnerLeft]: "partner-left",
  [CLOSE_CODES.replaced]: "replaced",
};

const SILENT: RoomSocketHandlers = {
  onMessage: () => undefined,
  onPreview: () => undefined,
  onLost: () => undefined,
  onEnded: () => undefined,
};

/** One seat's line to the room. Keeps itself connected until closed or ended by the server. */
export class RoomSocket {
  readonly #credentials: RoomCredentials;
  #handlers: RoomSocketHandlers;
  #socket: WebSocket | null = null;
  #failedAttempts = 0;
  #isLeaving = false;
  #retryTimer: ReturnType<typeof setTimeout> | undefined;
  #pingTimer: ReturnType<typeof setTimeout> | undefined;
  #silenceTimer: ReturnType<typeof setTimeout> | undefined;
  #farewellTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(credentials: RoomCredentials, handlers: RoomSocketHandlers) {
    this.#credentials = credentials;
    this.#handlers = handlers;
    window.addEventListener("online", this.#wake);
    document.addEventListener("visibilitychange", this.#wake);
    this.#connect();
  }

  /** Returns false, sending nothing, while there is no connection. */
  send(message: ClientMessage): boolean {
    if (this.#socket?.readyState !== WebSocket.OPEN) return false;
    this.#socket.send(JSON.stringify(message));
    return true;
  }

  sendCommand(command: RoomCommand): boolean {
    return this.send({ type: "command", command });
  }

  /** Sends a fallback preview, or skips it if the last one is still queued. */
  sendPreview(image: Blob): void {
    const socket = this.#socket;
    if (socket?.readyState !== WebSocket.OPEN || image.size > MAX_PREVIEW_BYTES) return;
    if (socket.bufferedAmount === 0) socket.send(image);
  }

  /** Tells the server this person left, then closes. If offline, keeps trying for a short while. */
  leave(): void {
    this.#handlers = SILENT;
    this.#isLeaving = true;
    if (this.sendCommand({ type: "leave" })) {
      this.close();
      return;
    }
    this.#farewellTimer = setTimeout(() => this.close(), FAREWELL_WITHIN_MS);
  }

  close(): void {
    window.removeEventListener("online", this.#wake);
    document.removeEventListener("visibilitychange", this.#wake);
    clearTimeout(this.#retryTimer);
    clearTimeout(this.#farewellTimer);
    this.#dropSocket();
  }

  #connect(): void {
    clearTimeout(this.#retryTimer);
    const socket = new WebSocket(socketUrl(this.#credentials.roomId));
    socket.binaryType = "arraybuffer";
    this.#socket = socket;
    this.#expectTrafficWithin(CONNECT_WITHIN_MS);

    // A replaced socket can still deliver events; only the current one counts.
    const whileCurrent =
      <E>(handle: (event: E) => void) =>
      (event: E): void => {
        if (this.#socket === socket) handle(event);
      };
    socket.onopen = whileCurrent(() => this.#greet());
    socket.onmessage = whileCurrent((event: MessageEvent<string | ArrayBuffer>) =>
      this.#receive(event.data),
    );
    socket.onclose = whileCurrent((event: CloseEvent) => this.#closedByServer(event.code));
  }

  #greet(): void {
    this.send({ type: "hello", seatKey: this.#credentials.seatKey });
    if (this.#isLeaving) {
      this.sendCommand({ type: "leave" });
      this.close();
      return;
    }
    this.#pingLater();
  }

  #receive(data: string | ArrayBuffer): void {
    clearTimeout(this.#silenceTimer);
    if (typeof data !== "string") {
      this.#handlers.onPreview(new Blob([data], { type: "image/jpeg" }));
      return;
    }
    if (data === "pong") {
      // Only now is the line known to last; one that opens and drops at once should keep backing off.
      this.#failedAttempts = 0;
      return;
    }
    const message = parseMessage(data);
    if (message) this.#handlers.onMessage(message);
  }

  #closedByServer(code: number): void {
    const ending = ENDINGS[code];
    if (!ending) {
      this.#reconnect();
      return;
    }
    const { onEnded } = this.#handlers;
    this.close();
    onEnded(ending);
  }

  #reconnect(): void {
    this.#dropSocket();
    this.#retryTimer = setTimeout(
      () => this.#connect(),
      backoffDelay(this.#failedAttempts++, RETRY),
    );
    this.#handlers.onLost();
  }

  #dropSocket(): void {
    clearTimeout(this.#pingTimer);
    clearTimeout(this.#silenceTimer);
    const socket = this.#socket;
    this.#socket = null;
    socket?.close();
  }

  #pingLater(): void {
    clearTimeout(this.#pingTimer);
    this.#pingTimer = setTimeout(() => {
      this.#ping(PONG_WITHIN_MS);
      this.#pingLater();
    }, PING_EVERY_MS);
  }

  #ping(pongWithinMs: number): void {
    this.#socket?.send("ping");
    this.#expectTrafficWithin(pongWithinMs);
  }

  /** A dead mobile connection can take minutes to report itself closed, so silence counts too. */
  #expectTrafficWithin(ms: number): void {
    clearTimeout(this.#silenceTimer);
    this.#silenceTimer = setTimeout(() => this.#reconnect(), ms);
  }

  /** The phone came back to the app or the network, so check the line now rather than later. */
  readonly #wake = (): void => {
    if (document.visibilityState !== "visible") return;
    if (!this.#socket) this.#connect();
    else if (this.#socket.readyState === WebSocket.OPEN) this.#ping(PONG_WITHIN_AFTER_WAKING_MS);
  };
}

function socketUrl(roomId: string): string {
  const url = new URL(`/api/rooms/${encodeURIComponent(roomId)}/socket`, window.location.href);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.href;
}

function parseMessage(data: string): ServerMessage | null {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}
