import { encodeGif, type Still } from "./gif.ts";

/** Counting colours takes seconds on a phone, and here nobody waits for a button meanwhile. */
self.addEventListener("message", ({ data }: MessageEvent<readonly Still[]>) => {
  self.postMessage(encodeGif(data));
});
