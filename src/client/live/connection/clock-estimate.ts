export interface ClockRoundTrip {
  readonly sentAt: number;
  readonly serverTime: number;
  readonly receivedAt: number;
}

interface Sample {
  readonly offset: number;
  readonly roundTripMs: number;
}

const REMEMBERED_SAMPLES = 16;
const TRUSTED_SAMPLES = 3;
const DRIFT_ALLOWANCE_MS = 20;

/**
 * Estimates how far the server's clock is ahead of the local one, as NTP does: each round trip
 * places the server's reading at its midpoint, which is wrong by at most half the round trip. The
 * quickest recent round trips are therefore the most accurate, and only those are averaged.
 */
export class ClockEstimate {
  #samples: readonly Sample[] = [];
  #offset: number | null = null;

  /** Null until the first round trip. */
  get offset(): number | null {
    return this.#offset;
  }

  add({ sentAt, serverTime, receivedAt }: ClockRoundTrip): void {
    const sample = {
      offset: serverTime - (sentAt + receivedAt) / 2,
      roundTripMs: receivedAt - sentAt,
    };
    const earlier = this.#isPossible(sample) ? this.#samples : [];
    this.#samples = [...earlier, sample].slice(-REMEMBERED_SAMPLES);
    this.#offset = averageOffset(quickest(this.#samples));
  }

  /** Whether the current estimate could produce this round trip. If not, the local clock jumped. */
  #isPossible({ offset, roundTripMs }: Sample): boolean {
    if (this.#offset === null) return true;
    return Math.abs(offset - this.#offset) <= roundTripMs / 2 + DRIFT_ALLOWANCE_MS;
  }
}

const quickest = (samples: readonly Sample[]): readonly Sample[] =>
  samples.toSorted((a, b) => a.roundTripMs - b.roundTripMs).slice(0, TRUSTED_SAMPLES);

const averageOffset = (samples: readonly Sample[]): number =>
  samples.reduce((sum, { offset }) => sum + offset, 0) / samples.length;
