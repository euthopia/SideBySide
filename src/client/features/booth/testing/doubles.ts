import type { Camera, StripRenderer } from "../../../booth/contracts.ts";

/** Stand-ins for the parts of the browser and the app that a component test can't run. */

export const aCamera = (): Camera => ({
  stream: new MediaStream(),
  facing: "front",
  mirrored: true,
  capture: () => Promise.reject(new Error("The screens never capture")),
  stop: () => undefined,
});

export const aStripRenderer = (): StripRenderer => ({
  strip: () => Promise.resolve(new Blob(["strip"], { type: "image/jpeg" })),
  card: () => Promise.resolve(new Blob(["card"], { type: "image/jpeg" })),
  sheet: () => Promise.resolve(new Blob(["sheet"], { type: "image/jpeg" })),
  cover: () => Promise.resolve(new Blob(["cover"], { type: "image/jpeg" })),
  postcard: () => Promise.resolve(new Blob(["postcard"], { type: "image/jpeg" })),
  square: () => Promise.resolve(new Blob(["square"], { type: "image/jpeg" })),
  month: () => Promise.resolve(new Blob(["month"], { type: "image/jpeg" })),
  gif: () => Promise.resolve(new Blob(["gif"], { type: "image/gif" })),
  reveal: () => Promise.resolve(new Blob(["reveal"], { type: "video/mp4" })),
});
