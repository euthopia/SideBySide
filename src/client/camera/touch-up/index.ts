import type { Camera } from "../../booth/contracts.ts";
import { playInBackground } from "../open-camera.ts";
import { takeStill } from "../still.ts";
import { SkinSmoother, type Smoothing } from "./skin-smoother.ts";

export type TouchUpLevel = "soft" | "more";

const SMOOTHING: Readonly<Record<TouchUpLevel, Smoothing>> = {
  soft: { texturedness: 0.0015, amount: 0.65 },
  more: { texturedness: 0.004, amount: 0.85 },
};

/** Live video is filtered thirty times a second, so it stays small enough to leave the shutter on time. */
const PREVIEW_HEIGHT = 720;

export const canTouchUp = (): boolean =>
  typeof WebGL2RenderingContext === "function" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function" &&
  typeof HTMLVideoElement.prototype.requestVideoFrameCallback === "function";

/**
 * The same camera with smoother skin. Its stream and its stills are both touched up, so the preview,
 * the partner's screen and the print always agree. Shape and skin colour are never changed.
 * Stopping it leaves the original camera running.
 */
export async function touchUp(
  camera: Camera,
  /** Asked for each frame, so the level can change without interrupting the picture. */
  level: () => TouchUpLevel,
  onLost: () => void,
): Promise<Camera> {
  const video = await playInBackground(camera.stream);
  const preview = new SkinSmoother(PREVIEW_HEIGHT);
  const print = new SkinSmoother(Number.POSITIVE_INFINITY);
  const smoothers = [preview, print];
  const draw = (smoother: SkinSmoother) => {
    if (video.videoWidth > 0) smoother.draw(video, SMOOTHING[level()]);
  };
  // The first picture is the slow one. Taking it now keeps it away from the first photo.
  for (const smoother of smoothers) {
    draw(smoother);
    smoother.canvas.addEventListener("webglcontextlost", onLost);
  }
  const stopDrawing = onEachFrame(video, () => {
    if (preview.isReady) draw(preview);
  });
  const stream = preview.canvas.captureStream();

  return {
    stream,
    facing: camera.facing,
    mirrored: camera.mirrored,
    capture: async (crop) => {
      if (camera.stream.getVideoTracks()[0]?.readyState !== "live") {
        throw new Error("The camera has stopped");
      }
      if (video.paused) await video.play();
      draw(print);
      const { canvas: image } = print;
      const { width, height } = image;
      return takeStill({ image, width, height, mirrored: camera.mirrored }, crop);
    },
    stop: () => {
      stopDrawing();
      for (const track of stream.getTracks()) track.stop();
      video.srcObject = null;
      for (const smoother of smoothers) {
        smoother.canvas.removeEventListener("webglcontextlost", onLost);
        smoother.close();
      }
    },
  };
}

function onEachFrame(video: HTMLVideoElement, act: () => void): () => void {
  let handle = 0;
  const step = () => {
    act();
    handle = video.requestVideoFrameCallback(step);
  };
  handle = video.requestVideoFrameCallback(step);
  return () => video.cancelVideoFrameCallback(handle);
}
