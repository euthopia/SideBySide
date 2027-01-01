import { partnerOf, type Seat } from "@shared/booth/vocabulary.ts";
import type { RoomCredentials } from "@shared/room/protocol.ts";
import type { Take } from "@shared/room/state.ts";
import { ApiError } from "../../api/http.ts";
import { downloadStill, uploadStill } from "../../api/relay.ts";
import { backoffDelay, wait } from "../timing.ts";
import { Errands } from "./errands.ts";
import type { ReceivedStill, StillChannel } from "./still-channel.ts";
import type { StillShelf } from "./still-shelf.ts";

const DIRECT_WITHIN_MS = 4_000;
const RETRY = { first: 1_000, max: 15_000 };
const PERMANENT_STATUSES: readonly number[] = [400, 401, 403, 413, 415];

export interface StillCourierOptions {
  readonly credentials: RoomCredentials;
  readonly shelf: StillShelf;
  /** The direct channel to the partner, when one is open. */
  readonly channel: () => StillChannel | null;
  /** Returns false if it could not be sent. */
  readonly confirm: (takeId: string) => boolean;
}

/**
 * Makes sure both phones end up with both halves of every take. A half goes straight to the partner
 * when it can and through the server when it cannot, and counts as delivered only once the receiver
 * has checked and stored it. Receiving the same half twice is harmless.
 */
export class StillCourier {
  readonly #options: StillCourierOptions;
  readonly #sending: Errands;
  readonly #fetching: Errands;
  #seat: Seat | null = null;
  #confirmed = new Set<string>();

  constructor(options: StillCourierOptions) {
    this.#options = options;
    this.#sending = new Errands((takeId, signal) => this.#deliver(takeId, signal));
    this.#fetching = new Errands((takeId, signal) => this.#fetch(takeId, signal));
  }

  /** Call whenever the room's takes or the halves held here change. */
  follow(takes: readonly Take[], seat: Seat): void {
    this.#seat = seat;
    const partner = partnerOf(seat);
    const { shelf } = this.#options;
    const undeliveredFrom = (sender: Seat) =>
      takes.filter(({ delivered }) => !delivered.includes(sender)).map(({ id }) => id);

    this.#sending.follow(undeliveredFrom(seat).filter((id) => shelf.get(id, seat)));
    const expected = undeliveredFrom(partner);
    this.#fetching.follow(expected.filter((id) => !shelf.get(id, partner)));
    for (const id of expected) if (shelf.get(id, partner)) this.#confirm(id);
  }

  /** A half that arrived over the direct channel. */
  async receive(still: ReceivedStill): Promise<void> {
    if (!this.#seat || this.#options.shelf.get(still.takeId, partnerOf(this.#seat))) return;
    await this.#store(still, partnerOf(this.#seat));
  }

  /** Confirmations sent just before a connection dropped may be lost, so they are sent again. */
  reconnected(): void {
    this.#confirmed = new Set();
  }

  close(): void {
    this.#sending.follow([]);
    this.#fetching.follow([]);
  }

  #confirm(takeId: string): void {
    if (this.#confirmed.has(takeId)) return;
    if (this.#options.confirm(takeId)) this.#confirmed.add(takeId);
  }

  /** Runs until the room reports the half delivered, which aborts it, or the server has a copy. */
  async #deliver(takeId: string, signal: AbortSignal): Promise<void> {
    const { shelf, credentials, channel } = this.#options;
    const photo = this.#seat && shelf.get(takeId, this.#seat);
    if (!photo) return;

    const direct = channel();
    if (direct) {
      const timeout = wait(DIRECT_WITHIN_MS, signal);
      await Promise.race([direct.send({ takeId, photo }).then(() => timeout), timeout]).catch(() =>
        signal.throwIfAborted(),
      );
    }
    await retrying(signal, () => uploadStill(credentials, takeId, photo, signal));
  }

  async #fetch(takeId: string, signal: AbortSignal): Promise<void> {
    if (!this.#seat) return;
    const partner = partnerOf(this.#seat);
    await retrying(signal, async () => {
      // Every attempt waits first: the direct channel is usually quicker.
      await wait(RETRY.first, signal);
      const photo = await downloadStill(this.#options.credentials, takeId, signal);
      if (!photo || !(await this.#store({ takeId, photo }, partner))) throw new StillNotReady();
    });
  }

  async #store({ takeId, photo }: ReceivedStill, seat: Seat): Promise<boolean> {
    if (!(await isReadablePhoto(photo))) return false;
    await this.#options.shelf.put({ takeId, seat, photo });
    return true;
  }
}

class StillNotReady extends Error {}

async function retrying(signal: AbortSignal, work: () => Promise<void>): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    try {
      await work();
      return;
    } catch (error) {
      signal.throwIfAborted();
      if (error instanceof ApiError && PERMANENT_STATUSES.includes(error.status)) throw error;
    }
    await wait(backoffDelay(attempt, RETRY), signal);
  }
}

async function isReadablePhoto(photo: Blob): Promise<boolean> {
  try {
    const image = await createImageBitmap(photo);
    image.close();
    return true;
  } catch {
    return false;
  }
}
