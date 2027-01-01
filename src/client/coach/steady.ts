/** Holds on to an answer until a different one comes twice in a row, so advice never flickers. */
export class Steady<T> {
  #held: T | undefined;
  #rival: T | undefined;

  take(next: T): T {
    if (this.#held === undefined || next === this.#held || next === this.#rival) {
      this.#held = next;
      this.#rival = undefined;
      return next;
    }
    this.#rival = next;
    return this.#held;
  }
}
