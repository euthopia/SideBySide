/** Background jobs by id. Each is started once, and aborted when its id is no longer wanted. */
export class Errands {
  readonly #running = new Map<string, AbortController>();
  readonly #run: (id: string, signal: AbortSignal) => Promise<void>;

  constructor(run: (id: string, signal: AbortSignal) => Promise<void>) {
    this.#run = run;
  }

  follow(wanted: readonly string[]): void {
    for (const [id, controller] of this.#running) {
      if (wanted.includes(id)) continue;
      controller.abort();
      this.#running.delete(id);
    }
    for (const id of wanted) {
      if (this.#running.has(id)) continue;
      const controller = new AbortController();
      this.#running.set(id, controller);
      this.#run(id, controller.signal).catch((error: unknown) => {
        if (import.meta.env.DEV && !controller.signal.aborted) console.debug("Gave up", id, error);
      });
    }
  }
}
