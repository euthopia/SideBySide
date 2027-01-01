import type { Camera } from "../booth/contracts.ts";
import { Store } from "../booth/observable.ts";
import { centreCrop } from "../camera/crop.ts";
import { type Advice, adviseOn } from "./advice.ts";
import type { BodyReader } from "./body-reader.ts";
import type { Mark } from "./mark.ts";
import { Steady } from "./steady.ts";

export type Coaching =
  | { readonly kind: "loading" }
  | { readonly kind: "watching"; readonly advice: Advice }
  | { readonly kind: "unavailable" };

const PICTURE_HEIGHT = 320;
/** Slow enough to leave the phone free, quick enough to feel like an answer. */
const PAUSE_MS = 300;

/** Watches one camera and keeps one piece of advice up to date. Readings are dropped as they are used. */
export class PoseCoach {
  readonly #store = new Store<Coaching>({ kind: "loading" });
  readonly #video = document.createElement("video");
  readonly #canvas = document.createElement("canvas");
  readonly #camera: Camera;
  #mark: Mark;
  #steady = new Steady<Advice>();
  #reader: BodyReader | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #isClosed = false;

  constructor(camera: Camera, mark: Mark, loadReader: () => Promise<BodyReader>) {
    this.#camera = camera;
    this.#mark = mark;
    this.#video.muted = true;
    this.#video.playsInline = true;
    this.#video.srcObject = camera.stream;
    void this.#start(loadReader);
  }

  readonly get = this.#store.get;
  readonly subscribe = this.#store.subscribe;

  aimFor(mark: Mark): void {
    this.#mark = mark;
    this.#steady = new Steady();
  }

  close(): void {
    this.#isClosed = true;
    clearTimeout(this.#timer);
    this.#video.srcObject = null;
  }

  async #start(loadReader: () => Promise<BodyReader>): Promise<void> {
    try {
      [this.#reader] = await Promise.all([loadReader(), this.#video.play()]);
      await this.#watch();
    } catch (error) {
      if (import.meta.env.DEV) console.debug("The coach could not start", error);
      if (!this.#isClosed) this.#store.set({ kind: "unavailable" });
    }
  }

  async #watch(): Promise<void> {
    if (this.#isClosed || !this.#reader) return;
    if (this.#draw()) {
      const body = await this.#reader.read(this.#canvas);
      if (this.#isClosed) return;
      this.#say(this.#steady.take(adviseOn(body, this.#mark, this.#isInPlace())));
    }
    this.#timer = setTimeout(() => void this.#watch().catch(() => this.#giveUp()), PAUSE_MS);
  }

  #giveUp(): void {
    this.#store.set({ kind: "unavailable" });
  }

  #isInPlace(): boolean {
    const coaching = this.#store.get();
    return coaching.kind === "watching" && coaching.advice === "in-place";
  }

  #say(advice: Advice): void {
    const coaching = this.#store.get();
    if (coaching.kind === "watching" && coaching.advice === advice) return;
    this.#store.set({ kind: "watching", advice });
  }

  /** The same crop and mirroring as the preview and the print, so a place here is a place there. */
  #draw(): boolean {
    const { videoWidth, videoHeight } = this.#video;
    const pen = this.#canvas.getContext("2d");
    if (!videoWidth || !pen) return false;
    const { source, output } = centreCrop(
      { width: videoWidth, height: videoHeight },
      { aspect: this.#mark.aspect, height: PICTURE_HEIGHT },
    );
    this.#canvas.width = output.width;
    this.#canvas.height = output.height;
    if (this.#camera.mirrored) pen.setTransform(-1, 0, 0, 1, output.width, 0);
    pen.drawImage(
      this.#video,
      ...[source.x, source.y, source.width, source.height],
      ...[0, 0, output.width, output.height],
    );
    return true;
  }
}
