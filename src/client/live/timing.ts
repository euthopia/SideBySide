/** Resolves after `ms`, or rejects as soon as the signal aborts. */
export function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

/** Exponential growth with jitter, so phones that dropped together do not all return together. */
export function backoffDelay(attempt: number, limits: { first: number; max: number }): number {
  const ceiling = Math.min(limits.max, limits.first * 2 ** attempt);
  return ceiling * (0.5 + Math.random() / 2);
}
