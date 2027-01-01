import { MAX_STILL_BYTES } from "@shared/room/protocol.ts";
import * as v from "valibot";

const CHUNK_BYTES = 16 * 1024;
const PAUSE_ABOVE_BYTES = 256 * 1024;
const RESUME_BELOW_BYTES = 64 * 1024;

export interface ReceivedStill {
  readonly takeId: string;
  readonly photo: Blob;
}

/** Announces a still. The chunks that follow belong to it until `size` bytes have arrived. */
const headerSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.object({
    takeId: v.string(),
    size: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_STILL_BYTES)),
  }),
);

interface Arrival {
  readonly takeId: string;
  readonly size: number;
  readonly chunks: ArrayBuffer[];
  received: number;
}

/** Moves whole stills over an ordered, reliable data channel, one at a time. */
export class StillChannel {
  readonly #channel: RTCDataChannel;
  readonly #onStill: (still: ReceivedStill) => void;
  #arrival: Arrival | null = null;
  #lastSend: Promise<void> = Promise.resolve();

  constructor(channel: RTCDataChannel, onStill: (still: ReceivedStill) => void) {
    this.#channel = channel;
    this.#onStill = onStill;
    channel.binaryType = "arraybuffer";
    channel.bufferedAmountLowThreshold = RESUME_BELOW_BYTES;
    channel.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => this.#receive(data);
  }

  get isOpen(): boolean {
    return this.#channel.readyState === "open";
  }

  /** Resolves once everything is queued for sending; rejects if the channel closes first. */
  send(still: ReceivedStill): Promise<void> {
    const sending = this.#lastSend.then(() => this.#transmit(still));
    this.#lastSend = sending.catch(() => undefined);
    return sending;
  }

  async #transmit({ takeId, photo }: ReceivedStill): Promise<void> {
    const bytes = await photo.arrayBuffer();
    this.#channel.send(JSON.stringify({ takeId, size: bytes.byteLength }));
    for (let start = 0; start < bytes.byteLength; start += CHUNK_BYTES) {
      if (this.#channel.bufferedAmount > PAUSE_ABOVE_BYTES) await this.#drained();
      this.#channel.send(bytes.slice(start, start + CHUNK_BYTES));
    }
  }

  #drained(): Promise<void> {
    return new Promise((resolve) => {
      const resume = () => {
        this.#channel.removeEventListener("bufferedamountlow", resume);
        this.#channel.removeEventListener("close", resume);
        resolve();
      };
      this.#channel.addEventListener("bufferedamountlow", resume);
      // Sending on a closed channel throws, which is how the caller learns of it.
      this.#channel.addEventListener("close", resume);
    });
  }

  #receive(data: string | ArrayBuffer): void {
    if (typeof data === "string") {
      const header = v.safeParse(headerSchema, data);
      this.#arrival = header.success ? { ...header.output, chunks: [], received: 0 } : null;
      return;
    }
    const arrival = this.#arrival;
    if (!arrival) return;
    arrival.chunks.push(data);
    arrival.received += data.byteLength;
    if (arrival.received < arrival.size) return;

    this.#arrival = null;
    if (arrival.received === arrival.size) {
      const photo = new Blob(arrival.chunks, { type: "image/jpeg" });
      this.#onStill({ takeId: arrival.takeId, photo });
    }
  }
}
