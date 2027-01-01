import type { Camera, Facing } from "../booth/contracts.ts";
import { CameraError, toCameraError } from "./camera-error.ts";
import { centreCrop } from "./crop.ts";

const JPEG_QUALITY = 0.92;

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
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: facing === "front" ? "user" : "environment" },
        width: { ideal: 1920 },
        height: { ideal: 1440 },
        frameRate: { ideal: 30 },
      },
    });
  } catch (error) {
    throw toCameraError(error);
  }
}

/** An off-screen video that always holds the newest frame, independent of what the UI renders. */
async function playInBackground(stream: MediaStream): Promise<HTMLVideoElement> {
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

    const { source, output } = centreCrop({ width, height }, crop);
    const canvas = document.createElement("canvas");
    canvas.width = output.width;
    canvas.height = output.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas is available");

    if (this.mirrored) {
      context.translate(output.width, 0);
      context.scale(-1, 1);
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(
      this.#video,
      source.x,
      source.y,
      source.width,
      source.height,
      0,
      0,
      output.width,
      output.height,
    );
    return encodeJpeg(canvas);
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

function encodeJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The still could not be encoded"))),
      "image/jpeg",
      JPEG_QUALITY,
    );
  });
}
