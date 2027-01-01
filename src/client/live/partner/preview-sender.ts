import { HALF_ASPECT } from "@shared/booth/vocabulary.ts";
import { MAX_PREVIEW_BYTES } from "@shared/room/protocol.ts";
import type { Camera } from "../../booth/contracts.ts";

const EVERY_MS = 1000;
const LARGEST_HEIGHT = 480;

/** Sends about one small still per second while there is no direct connection for video. */
export class PreviewSender {
  readonly #send: (image: Blob) => void;
  #timer: ReturnType<typeof setInterval> | undefined;
  #height = LARGEST_HEIGHT;
  #isBusy = false;

  constructor(send: (image: Blob) => void) {
    this.#send = send;
  }

  /** Passing null stops. */
  follow(camera: Camera | null): void {
    clearInterval(this.#timer);
    if (camera) this.#timer = setInterval(() => void this.#sendStill(camera), EVERY_MS);
  }

  async #sendStill(camera: Camera): Promise<void> {
    if (this.#isBusy) return;
    this.#isBusy = true;
    try {
      const image = await camera.capture({ aspect: HALF_ASPECT, height: this.#height });
      if (image.size <= MAX_PREVIEW_BYTES) this.#send(image);
      else this.#height = Math.round(this.#height * 0.75);
    } catch {
      // The camera is between states, such as being switched; the next second tries again.
    } finally {
      this.#isBusy = false;
    }
  }
}
