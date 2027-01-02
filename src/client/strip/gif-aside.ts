import type { Still } from "./gif.ts";

/** Encodes a GIF away from the page. The stills go along and can't be used here afterwards. */
export function encodeGifAside(stills: readonly Still[]): Promise<Blob> {
  const worker = new Worker(new URL("./gif-worker.ts", import.meta.url), { type: "module" });
  return new Promise<Blob>((resolve, reject) => {
    worker.addEventListener("message", ({ data }: MessageEvent<Blob>) => resolve(data));
    worker.addEventListener("error", () => reject(new Error("The GIF could not be made")));
    worker.postMessage(
      stills,
      stills.map(({ data }) => data.buffer),
    );
  }).finally(() => worker.terminate());
}
