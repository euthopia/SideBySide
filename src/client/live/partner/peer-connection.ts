import type { LinkPayload } from "./signals.ts";

const PREVIEW_HEIGHT = 640;
const PREVIEW_BITRATE = 600_000;
const PREVIEW_FRAME_RATE = 30;

export interface PeerConnectionOptions {
  /** On colliding offers the polite side gives way. */
  readonly polite: boolean;
  readonly iceServers: readonly RTCIceServer[];
  readonly send: (payload: LinkPayload) => void;
  readonly onStateChange: (state: RTCPeerConnectionState) => void;
  readonly onStream: (stream: MediaStream) => void;
}

/** One RTCPeerConnection using the "perfect negotiation" pattern. Carries video and stills, never audio. */
export class PeerConnection {
  readonly stillChannel: RTCDataChannel;
  readonly #rtc: RTCPeerConnection;
  readonly #options: PeerConnectionOptions;
  #sender: RTCRtpSender | null = null;
  #isMakingOffer = false;
  #isIgnoringOffer = false;
  #isSettingAnswer = false;

  constructor(options: PeerConnectionOptions) {
    this.#options = options;
    this.#rtc = new RTCPeerConnection({ iceServers: [...options.iceServers] });
    this.#rtc.onnegotiationneeded = () => this.#offer();
    this.#rtc.onicecandidate = ({ candidate }) => {
      if (candidate) options.send({ candidate: candidate.toJSON() });
    };
    this.#rtc.onconnectionstatechange = () => {
      if (this.#rtc.connectionState === "connected") void this.#limitPreview();
      options.onStateChange(this.#rtc.connectionState);
    };
    this.#rtc.ontrack = ({ streams, track }) =>
      options.onStream(streams[0] ?? new MediaStream([track]));
    // Opened by both sides under one id, so neither has to wait for the other to announce it.
    this.stillChannel = this.#rtc.createDataChannel("stills", { negotiated: true, id: 0 });
  }

  async showCamera(stream: MediaStream): Promise<void> {
    const [track] = stream.getVideoTracks();
    if (!track) return;
    if (this.#sender) await this.#sender.replaceTrack(track);
    else this.#sender = this.#rtc.addTrack(track, stream);
    await this.#limitPreview();
  }

  async accept(payload: LinkPayload): Promise<void> {
    if ("candidate" in payload) await this.#acceptCandidate(payload.candidate);
    else await this.#acceptDescription(payload.description);
  }

  restartIce(): void {
    this.#rtc.restartIce();
  }

  close(): void {
    this.#rtc.onnegotiationneeded = null;
    this.#rtc.onicecandidate = null;
    this.#rtc.onconnectionstatechange = null;
    this.#rtc.ontrack = null;
    this.#rtc.close();
  }

  async #offer(): Promise<void> {
    try {
      this.#isMakingOffer = true;
      await this.#describe();
    } finally {
      this.#isMakingOffer = false;
    }
  }

  async #acceptDescription(description: RTCSessionDescriptionInit): Promise<void> {
    const isOffer = description.type === "offer";
    const isSettled = this.#rtc.signalingState === "stable" || this.#isSettingAnswer;
    const collides = isOffer && (this.#isMakingOffer || !isSettled);
    this.#isIgnoringOffer = collides && !this.#options.polite;
    if (this.#isIgnoringOffer) return;

    this.#isSettingAnswer = description.type === "answer";
    await this.#rtc.setRemoteDescription(description).finally(() => {
      this.#isSettingAnswer = false;
    });
    if (isOffer) await this.#describe();
  }

  async #acceptCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    try {
      await this.#rtc.addIceCandidate(candidate);
    } catch (error) {
      if (!this.#isIgnoringOffer) throw error;
    }
  }

  async #describe(): Promise<void> {
    await this.#rtc.setLocalDescription();
    const description = this.#rtc.localDescription;
    if (description) this.#options.send({ description: description.toJSON() });
  }

  /** The stream is only a viewfinder; a small, fluid picture keeps the delay low. */
  async #limitPreview(): Promise<void> {
    const sender = this.#sender;
    const height = sender?.track?.getSettings().height ?? PREVIEW_HEIGHT;
    const parameters = sender?.getParameters();
    const [encoding] = parameters?.encodings ?? [];
    if (!sender || !parameters || !encoding) return;
    encoding.scaleResolutionDownBy = Math.max(1, height / PREVIEW_HEIGHT);
    encoding.maxBitrate = PREVIEW_BITRATE;
    encoding.maxFramerate = PREVIEW_FRAME_RATE;
    parameters.degradationPreference = "maintain-framerate";
    // Some browsers refuse individual settings; the preview then just uses their defaults.
    await sender.setParameters(parameters).catch(() => undefined);
  }
}
