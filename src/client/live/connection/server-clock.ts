import { ClockEstimate } from "./clock-estimate.ts";

const BURST_SIZE = 5;
const BURST_SPACING_MS = 150;
const RESAMPLE_EVERY_MS = 20_000;

/**
 * The server's clock as seen from this phone. It advances with performance.now(), so a change to
 * the phone's wall clock during a countdown has no effect.
 */
export class ServerClock {
  readonly #estimate = new ClockEstimate();
  readonly #sendSample: (sentAt: number) => void;
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();

  constructor(sendSample: (sentAt: number) => void) {
    this.#sendSample = sendSample;
  }

  get isSynchronised(): boolean {
    return this.#estimate.offset !== null;
  }

  readonly now = (): number =>
    this.#estimate.offset === null ? Date.now() : performance.now() + this.#estimate.offset;

  /** Samples in a short burst, then keeps resampling until stopped. */
  start(): void {
    this.stop();
    document.addEventListener("visibilitychange", this.#resampleWhenVisible);
    for (let i = 0; i < BURST_SIZE; i++) {
      this.#after(i * BURST_SPACING_MS, () => this.#sendSample(performance.now()));
    }
    this.#after(RESAMPLE_EVERY_MS, () => this.start());
  }

  stop(): void {
    document.removeEventListener("visibilitychange", this.#resampleWhenVisible);
    for (const timer of this.#timers) clearTimeout(timer);
    this.#timers.clear();
  }

  receive({ sentAt, serverTime }: { sentAt: number; serverTime: number }): void {
    this.#estimate.add({ sentAt, serverTime, receivedAt: performance.now() });
  }

  /** On some phones performance.now() stands still during sleep. */
  readonly #resampleWhenVisible = (): void => {
    if (document.visibilityState === "visible") this.start();
  };

  #after(ms: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      run();
    }, ms);
    this.#timers.add(timer);
  }
}
