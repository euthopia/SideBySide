import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import type { ClientMessage, ServerMessage } from "@shared/room/protocol.ts";
import type { RoomState } from "@shared/room/state.ts";
import { vi } from "vitest";
import type { Camera } from "../booth/contracts.ts";

/** Stand-ins for the browser features a live session talks to. Used only by tests. */

export class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  static readonly all: FakeSocket[] = [];
  static get latest(): FakeSocket {
    const socket = FakeSocket.all.at(-1);
    if (!socket) throw new Error("No socket was opened");
    return socket;
  }

  readonly url: string;
  readyState = 0;
  bufferedAmount = 0;
  binaryType = "blob";
  onopen: ((event: Event) => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  readonly sent: (string | Blob)[] = [];

  constructor(url: string) {
    super();
    this.url = url;
    FakeSocket.all.push(this);
  }

  send(data: string | Blob): void {
    this.sent.push(data);
  }

  close(): void {
    this.readyState = 3;
  }

  get messages(): ClientMessage[] {
    return this.sent
      .filter((data) => typeof data === "string" && data !== "ping")
      .map((data) => JSON.parse(String(data)));
  }

  get commands() {
    return this.messages.flatMap((message) => (message.type === "command" ? message.command : []));
  }

  open(): void {
    this.readyState = FakeSocket.OPEN;
    this.onopen?.(new Event("open"));
  }

  receive(message: ServerMessage): void {
    this.receiveRaw(JSON.stringify(message));
  }

  receiveRaw(data: string | ArrayBuffer): void {
    this.onmessage?.(new MessageEvent("message", { data }));
  }

  drop(code = 1006): void {
    this.readyState = 3;
    this.onclose?.(new CloseEvent("close", { code }));
  }
}

export class FakeDataChannel extends EventTarget {
  readyState = "connecting";
  binaryType = "blob";
  bufferedAmount = 0;
  bufferedAmountLowThreshold = 0;
  onmessage: ((event: MessageEvent) => void) | null = null;
  readonly sent: (string | ArrayBuffer)[] = [];

  send(data: string | ArrayBuffer): void {
    if (this.readyState !== "open") throw new DOMException("", "InvalidStateError");
    this.sent.push(data);
  }

  receive(data: string | ArrayBuffer): void {
    this.onmessage?.(new MessageEvent("message", { data }));
  }
}

const describeSession = (type: RTCSdpType) => {
  const description = { type, sdp: "v=0" };
  return { ...description, toJSON: () => description };
};

/** Signals like a real peer connection but connects only when a test says so. */
export class FakePeer {
  static readonly all: FakePeer[] = [];
  static get latest(): FakePeer {
    const peer = FakePeer.all.at(-1);
    if (!peer) throw new Error("No peer connection was made");
    return peer;
  }

  readonly channel = new FakeDataChannel();
  readonly sender = {
    track: null as MediaStreamTrack | null,
    replaceTrack: vi.fn(async (track: MediaStreamTrack) => {
      this.sender.track = track;
    }),
    getParameters: () => ({ encodings: [{}] }),
    setParameters: vi.fn(async (_parameters: RTCRtpSendParameters) => undefined),
  };
  connectionState = "new";
  signalingState = "stable";
  isClosed = false;
  localDescription: ReturnType<typeof describeSession> | null = null;
  remoteDescription: RTCSessionDescriptionInit | null = null;
  onnegotiationneeded: (() => void) | null = null;
  onicecandidate: ((event: { candidate: null }) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  ontrack: ((event: { streams: MediaStream[] }) => void) | null = null;

  constructor() {
    FakePeer.all.push(this);
  }

  createDataChannel(): FakeDataChannel {
    queueMicrotask(() => this.onnegotiationneeded?.());
    return this.channel;
  }

  addTrack(track: MediaStreamTrack) {
    this.sender.track = track;
    return this.sender;
  }

  async setLocalDescription(): Promise<void> {
    const isAnswering = this.signalingState === "have-remote-offer";
    this.localDescription = describeSession(isAnswering ? "answer" : "offer");
    this.signalingState = isAnswering ? "stable" : "have-local-offer";
  }

  async setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void> {
    this.remoteDescription = description;
    this.signalingState = description.type === "offer" ? "have-remote-offer" : "stable";
  }

  async addIceCandidate(): Promise<void> {}

  restartIce(): void {}

  close(): void {
    this.isClosed = true;
  }

  become(state: string): void {
    this.connectionState = state;
    this.channel.readyState = state === "connected" ? "open" : "closed";
    this.onconnectionstatechange?.();
  }

  showVideo(stream: MediaStream): void {
    this.ontrack?.({ streams: [stream] });
  }
}

export function fakeCamera(overrides: Partial<Camera> = {}): Camera {
  const track = { getSettings: () => ({ height: 1920 }) } as unknown as MediaStreamTrack;
  return {
    stream: { getVideoTracks: () => [track] } as unknown as MediaStream,
    facing: "front",
    mirrored: true,
    capture: vi.fn(async () => new Blob(["captured"], { type: "image/jpeg" })),
    stop: vi.fn(),
    ...overrides,
  };
}

const person = (name: string) => ({ name, connected: true, ready: false });

export function roomState(overrides: Partial<RoomState> = {}): RoomState {
  return {
    phase: "framing",
    revision: 1,
    card: "classic",
    expiresAt: 0,
    people: { host: person("Mina"), guest: person("Theo") },
    knock: null,
    countdown: 3,
    pace: "step",
    secret: false,
    mood: "sweet",
    prompts: [],
    slots: Array.from({ length: SHOTS_PER_STRIP }, () => ({
      kept: null,
      challenger: null,
      challengerVotes: [],
      retakesUsed: 0,
    })),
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
    compositionRevision: 0,
    revealAt: null,
    sharing: {
      strip: { status: "private" },
      gif: { status: "private" },
      reveal: { status: "private" },
    },
    notice: null,
    ...overrides,
  };
}
