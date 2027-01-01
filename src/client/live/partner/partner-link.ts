import { type ReceivedStill, StillChannel } from "../stills/still-channel.ts";
import { PeerConnection } from "./peer-connection.ts";
import type { LinkPayload, LinkSignal } from "./signals.ts";

const CONNECT_WITHIN_MS = 8_000;
const MAX_CONNECT_WITHIN_MS = 30_000;

export interface PartnerLinkOptions {
  /** The host leads: it wins colliding offers and starts again when a connection cannot be made. */
  readonly isHost: boolean;
  readonly loadIceServers: () => Promise<readonly RTCIceServer[]>;
  readonly send: (signal: LinkSignal) => void;
  readonly isPartnerReachable: () => boolean;
  readonly onChange: () => void;
  readonly onStill: (still: ReceivedStill) => void;
}

interface Peer {
  readonly id: string;
  readonly connection: PeerConnection;
  readonly stills: StillChannel;
  /** The partner's peer, once heard from. A different one later means they reloaded. */
  partnerId: string | null;
  isConnected: boolean;
  stream: MediaStream | null;
}

/**
 * The direct connection to the partner. Replaces its peer connection whenever either phone had to
 * start afresh, so a reload, a lost message or a changed network always ends in a new attempt.
 */
export class PartnerLink {
  readonly #options: PartnerLinkOptions;
  #peer: Peer | null = null;
  #camera: MediaStream | null = null;
  #earlySignals: LinkSignal[] = [];
  #attempt = 0;
  #failures = 0;
  #isUnavailable = false;
  #deadline: ReturnType<typeof setTimeout> | undefined;

  constructor(options: PartnerLinkOptions) {
    this.#options = options;
  }

  open(): void {
    void this.#startPeer();
  }

  /** The partner's live video, only while the connection is up. */
  get stream(): MediaStream | null {
    return this.#peer?.isConnected ? this.#peer.stream : null;
  }

  /** True once connecting has failed or taken too long, until it succeeds. */
  get isUnavailable(): boolean {
    return this.#isUnavailable;
  }

  get stillChannel(): StillChannel | null {
    return this.#peer?.stills.isOpen ? this.#peer.stills : null;
  }

  showCamera(stream: MediaStream): void {
    this.#camera = stream;
    if (this.#peer) this.#attempted(this.#peer.connection.showCamera(stream));
  }

  receive(signal: LinkSignal): void {
    const peer = this.#peer;
    if (!peer) {
      this.#earlySignals.push(signal);
      return;
    }
    if (signal.to !== null && signal.to !== peer.id) return;
    if (peer.partnerId !== null && peer.partnerId !== signal.from) {
      this.#earlySignals.push(signal);
      void this.#startPeer();
      return;
    }
    peer.partnerId = signal.from;
    this.#attempted(peer.connection.accept(signal.payload));
  }

  close(): void {
    this.#attempt++;
    clearTimeout(this.#deadline);
    this.#peer?.connection.close();
    this.#peer = null;
  }

  async #startPeer(): Promise<void> {
    this.close();
    const attempt = this.#attempt;
    this.#expectConnection();
    this.#options.onChange();

    // Without relay servers a direct connection may still work, for example on one network.
    const iceServers = await this.#options.loadIceServers().catch(() => []);
    if (attempt !== this.#attempt) return;

    this.#peer = this.#createPeer(iceServers);
    if (this.#camera) this.showCamera(this.#camera);
    const signals = this.#earlySignals;
    this.#earlySignals = [];
    for (const signal of signals) this.receive(signal);
  }

  #createPeer(iceServers: readonly RTCIceServer[]): Peer {
    const id = crypto.randomUUID();
    const connection = new PeerConnection({
      polite: !this.#options.isHost,
      iceServers,
      send: (payload: LinkPayload) =>
        this.#options.send({ kind: "link", from: id, to: peer.partnerId, payload }),
      onStateChange: (state) => this.#follow(peer, state),
      onStream: (stream) => {
        peer.stream = stream;
        this.#options.onChange();
      },
    });
    const stills = new StillChannel(connection.stillChannel, this.#options.onStill);
    const peer: Peer = {
      id,
      connection,
      stills,
      partnerId: null,
      isConnected: false,
      stream: null,
    };
    return peer;
  }

  #follow(peer: Peer, state: RTCPeerConnectionState): void {
    const wasConnected = peer.isConnected;
    peer.isConnected = state === "connected";
    if (peer.isConnected) {
      clearTimeout(this.#deadline);
      this.#failures = 0;
      this.#isUnavailable = false;
    } else if (state === "failed") {
      this.#isUnavailable = true;
      peer.connection.restartIce();
      this.#expectConnection();
    } else if (wasConnected) {
      this.#expectConnection();
    }
    this.#options.onChange();
  }

  /** Starts over if nothing connects in time; only the host does, so the two never start over at once. */
  #expectConnection(): void {
    clearTimeout(this.#deadline);
    const patience = Math.min(MAX_CONNECT_WITHIN_MS, CONNECT_WITHIN_MS * 2 ** this.#failures);
    this.#deadline = setTimeout(() => {
      this.#failures++;
      this.#isUnavailable = true;
      if (this.#options.isHost && this.#options.isPartnerReachable()) void this.#startPeer();
      else this.#expectConnection();
      this.#options.onChange();
    }, patience);
  }

  /** A negotiation step that fails leaves the link unconnected, which the deadline puts right. */
  #attempted(step: Promise<void>): void {
    step.catch((error: unknown) => {
      if (import.meta.env.DEV) console.debug("Partner link step failed", error);
    });
  }
}
