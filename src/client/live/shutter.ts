import { HALF_ASPECT, type Seat } from "@shared/booth/vocabulary.ts";
import type { RoomCommand } from "@shared/room/commands.ts";
import type { Shot } from "@shared/room/state.ts";
import type { Camera } from "../booth/contracts.ts";
import { fireAt, MAX_LATENESS_MS } from "../camera/index.ts";
import type { ServerClock } from "./connection/server-clock.ts";

const HALF_HEIGHT = 1080;

export interface ShutterOptions {
  readonly clock: ServerClock;
  /** Returns false if it could not be sent. */
  readonly send: (command: RoomCommand) => boolean;
  /** Stores this phone's half of a take. */
  readonly keep: (takeId: string, photo: Blob) => Promise<void>;
}

interface Exposure {
  readonly shotId: string;
  readonly fireAt: number;
  readonly cancel: () => void;
  /** Null until the exposure is over. */
  succeeded: boolean | null;
}

/** Fires this phone's shutter at the moment the room agreed, and only for the room's current shot. */
export class Shutter {
  readonly #options: ShutterOptions;
  #camera: Camera | null = null;
  #shot: Shot | null = null;
  #seat: Seat | null = null;
  #exposure: Exposure | null = null;
  #sentOnThisConnection = new Set<string>();

  constructor(options: ShutterOptions) {
    this.#options = options;
  }

  setCamera(camera: Camera): void {
    this.#camera = camera;
    this.#advance();
  }

  follow(shot: Shot | null, seat: Seat): void {
    this.#shot = shot;
    this.#seat = seat;
    this.#advance();
  }

  reconnected(): void {
    this.#sentOnThisConnection = new Set();
  }

  close(): void {
    this.#shot = null;
    this.#advance();
  }

  #advance(): void {
    const shot = this.#shot;
    if (this.#exposure && !isFor(this.#exposure, shot)) {
      this.#exposure.cancel();
      this.#exposure = null;
    }
    if (!shot || !this.#seat) return;

    if (!shot.acknowledged.includes(this.#seat)) this.#acknowledge(shot);
    if (shot.fireAt !== null) this.#exposure ??= this.#schedule(shot.id, shot.fireAt);
    if (!shot.captured.includes(this.#seat)) this.#report();
  }

  /** Acknowledging promises a well-timed photo, so it waits for a camera and a known clock. */
  #acknowledge(shot: Shot): void {
    if (!this.#camera || !this.#options.clock.isSynchronised) return;
    this.#sendOnce({ type: "acknowledge-shot", shotId: shot.id });
  }

  #schedule(shotId: string, time: number): Exposure {
    const exposure: Exposure = {
      shotId,
      fireAt: time,
      cancel: fireAt(this.#options.clock.now, time, (lateness) => {
        if (import.meta.env.DEV) console.debug(`Shutter ${shotId}: ${lateness.toFixed(1)} ms late`);
        void this.#expose(exposure, lateness);
      }),
      succeeded: null,
    };
    return exposure;
  }

  async #expose(exposure: Exposure, lateness: number): Promise<void> {
    try {
      if (!this.#camera || lateness > MAX_LATENESS_MS) throw new Error("The shutter was missed");
      const photo = await this.#camera.capture({ aspect: HALF_ASPECT, height: HALF_HEIGHT });
      if (this.#exposure !== exposure) return;
      await this.#options.keep(exposure.shotId, photo);
      exposure.succeeded = true;
    } catch {
      exposure.succeeded = false;
    }
    if (this.#exposure === exposure) this.#report();
  }

  #report(): void {
    if (!this.#exposure || this.#exposure.succeeded === null) return;
    const { shotId, succeeded } = this.#exposure;
    this.#sendOnce({ type: "report-capture", shotId, ok: succeeded });
  }

  #sendOnce(command: Extract<RoomCommand, { shotId: string }>): void {
    const key = `${command.type} ${command.shotId}`;
    if (this.#sentOnThisConnection.has(key)) return;
    if (this.#options.send(command)) this.#sentOnThisConnection.add(key);
  }
}

const isFor = (exposure: Exposure, shot: Shot | null): boolean =>
  exposure.shotId === shot?.id && exposure.fireAt === shot.fireAt;
