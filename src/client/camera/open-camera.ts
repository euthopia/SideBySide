import type { Camera, Facing } from "../booth/contracts.ts";
import { CameraError, toCameraError } from "./camera-error.ts";
import { takeStill } from "./still.ts";

export function cameraSupport(): "ready" | "insecure" | "unsupported" {
  if (!window.isSecureContext) return "insecure";
  // Typed as always present, but older and embedded browsers leave it out.
  const devices: MediaDevices | undefined = navigator.mediaDevices;
  return typeof devices?.getUserMedia === "function" ? "ready" : "unsupported";
}

export async function openCamera({ facing }: { facing: Facing }): Promise<Camera> {
  const support = cameraSupport();
  if (support !== "ready") throw new CameraError(support);

  const stream = await requestStream(facing);
  try {
    const video = await playInBackground(stream);
    return new StreamCamera(stream, video, facing);
  } catch (error) {
    stopTracks(stream);
    throw toCameraError(error);
  }
}

async function requestStream(facing: Facing): Promise<MediaStream> {
  const ask = (frameRate: ConstrainULong) =>
    navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facing === "front" ? "user" : "environment" },
        // More than most front cameras have, so each gives the best it can.
        width: { ideal: 2560 },
        height: { ideal: 1920 },
        frameRate,
      },
    });
  try {
    // Some cameras offer their largest picture only a few times a second, and a preview that stutters
    // is worse than a slightly smaller photo. One that is never this quick is used as it is.
    return await ask({ ideal: 30, min: 24 }).catch((error: unknown) => {
      if (error instanceof Error && error.name === "OverconstrainedError")
        return ask({ ideal: 30 });
      throw error;
    });
  } catch (error) {
    throw toCameraError(error);
  }
}

/** An off-screen video that always holds the newest frame, independent of what the UI renders. */
export async function playInBackground(stream: MediaStream): Promise<HTMLVideoElement> {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  return video;
}

function stopTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop();
}

class StreamCamera implements Camera {
  readonly stream: MediaStream;
  readonly facing: Facing;
  readonly mirrored: boolean;
  readonly #video: HTMLVideoElement;

  constructor(stream: MediaStream, video: HTMLVideoElement, requested: Facing) {
    this.stream = stream;
    this.#video = video;
    this.facing = actualFacing(stream) ?? requested;
    this.mirrored = this.facing === "front";
    document.addEventListener("visibilitychange", this.#resumeWhenVisible);
  }

  // Draws the live frame because ImageCapture.takePhoto is slow, may fire the flash and would break shutter timing.
  async capture(crop: { aspect: number; height: number }): Promise<Blob> {
    const [track] = this.stream.getVideoTracks();
    if (track?.readyState !== "live") throw new Error("The camera has stopped");
    if (this.#video.paused) await this.#video.play();

    const { videoWidth: width, videoHeight: height } = this.#video;
    if (width === 0 || height === 0) throw new Error("The camera has no picture yet");

    return takeStill({ image: this.#video, width, height, mirrored: this.mirrored }, crop);
  }

  stop(): void {
    document.removeEventListener("visibilitychange", this.#resumeWhenVisible);
    stopTracks(this.stream);
    this.#video.srcObject = null;
  }

  /** Phones pause background video when the app is hidden and do not always restart it. */
  readonly #resumeWhenVisible = (): void => {
    if (document.visibilityState !== "visible") return;
    // A refusal surfaces at the next capture, which tries again.
    this.#video.play().catch(() => undefined);
  };
}

/** What the browser actually opened: a laptop has no rear camera whatever was requested. */
function actualFacing(stream: MediaStream): Facing | null {
  const mode = stream.getVideoTracks()[0]?.getSettings().facingMode;
  if (mode === "user") return "front";
  return mode === "environment" ? "rear" : null;
}
