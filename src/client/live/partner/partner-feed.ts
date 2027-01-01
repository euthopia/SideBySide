import type { Camera, PartnerView } from "../../booth/contracts.ts";
import type { ReceivedStill, StillChannel } from "../stills/still-channel.ts";
import { PartnerLink } from "./partner-link.ts";
import { PreviewSender } from "./preview-sender.ts";
import { type PartnerSignal, parseSignal } from "./signals.ts";

export interface PartnerFeedOptions {
  readonly isHost: boolean;
  readonly loadIceServers: () => Promise<readonly RTCIceServer[]>;
  readonly sendSignal: (signal: PartnerSignal) => void;
  readonly sendPreview: (image: Blob) => void;
  readonly onView: (view: PartnerView) => void;
  readonly onStill: (still: ReceivedStill) => void;
}

const NO_VIEW: PartnerView = { kind: "none" };

/** Seeing each other: live video when a direct connection works, a still each second when not. */
export class PartnerFeed {
  readonly #options: PartnerFeedOptions;
  readonly #link: PartnerLink;
  readonly #previews: PreviewSender;
  #view: PartnerView = NO_VIEW;
  #camera: Camera | null = null;
  #previewedCamera: Camera | null = null;
  /** Most people start on the front camera, so this is right until they say otherwise. */
  #isPartnerMirrored = true;
  #isPartnerOnline = true;
  #stillUrl: string | null = null;

  constructor(options: PartnerFeedOptions) {
    this.#options = options;
    this.#previews = new PreviewSender(options.sendPreview);
    this.#link = new PartnerLink({
      isHost: options.isHost,
      loadIceServers: options.loadIceServers,
      send: options.sendSignal,
      isPartnerReachable: () => this.#isPartnerOnline,
      onChange: () => this.#refresh(),
      onStill: options.onStill,
    });
    this.#link.open();
  }

  get stillChannel(): StillChannel | null {
    return this.#link.stillChannel;
  }

  showCamera(camera: Camera): void {
    this.#camera = camera;
    this.#link.showCamera(camera.stream);
    this.describeCamera();
    this.#refresh();
  }

  /** Repeated whenever a message may have been missed: a reconnection on either side. */
  describeCamera(): void {
    if (this.#camera) this.#options.sendSignal({ kind: "camera", mirrored: this.#camera.mirrored });
  }

  setPartnerOnline(isOnline: boolean): void {
    if (isOnline === this.#isPartnerOnline) return;
    this.#isPartnerOnline = isOnline;
    if (isOnline) this.describeCamera();
    else this.#replaceStill(null);
    this.#refresh();
  }

  receiveSignal(data: unknown): void {
    const signal = parseSignal(data);
    if (signal?.kind === "link") this.#link.receive(signal);
    if (signal?.kind === "camera") {
      this.#isPartnerMirrored = signal.mirrored;
      this.#refresh();
    }
  }

  receivePreview(image: Blob): void {
    if (this.#link.stream) return;
    this.#replaceStill(URL.createObjectURL(image));
  }

  close(): void {
    this.#link.close();
    this.#previews.follow(null);
    this.#options.onView(NO_VIEW);
    if (this.#stillUrl) URL.revokeObjectURL(this.#stillUrl);
    this.#stillUrl = null;
  }

  /** The old image is released only after the screen has been given the new one. */
  #replaceStill(url: string | null): void {
    const previous = this.#stillUrl;
    this.#stillUrl = url;
    this.#refresh();
    if (previous) URL.revokeObjectURL(previous);
  }

  #refresh(): void {
    const stream = this.#link.stream;
    if (stream && this.#stillUrl) {
      this.#replaceStill(null);
      return;
    }
    this.#publish(this.#currentView(stream));
    this.#sharePreviews(this.#link.isUnavailable && this.#isPartnerOnline ? this.#camera : null);
  }

  #currentView(stream: MediaStream | null): PartnerView {
    if (stream) return { kind: "stream", stream, mirrored: this.#isPartnerMirrored };
    return this.#stillUrl ? { kind: "stills", url: this.#stillUrl } : NO_VIEW;
  }

  #publish(view: PartnerView): void {
    if (isSameView(view, this.#view)) return;
    this.#view = view;
    this.#options.onView(view);
  }

  #sharePreviews(camera: Camera | null): void {
    if (camera === this.#previewedCamera) return;
    this.#previewedCamera = camera;
    this.#previews.follow(camera);
  }
}

function isSameView(a: PartnerView, b: PartnerView): boolean {
  if (a.kind === "stream" && b.kind === "stream") {
    return a.stream === b.stream && a.mirrored === b.mirrored;
  }
  if (a.kind === "stills" && b.kind === "stills") return a.url === b.url;
  return a.kind === b.kind;
}
