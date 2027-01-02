import type { Camera } from "../booth/contracts.ts";
import { createCanvas, toJpeg } from "../strip/index.ts";
import { samplePhotos } from "./sample-photos.ts";

const PREVIEW = { width: 960, height: 720 } as const;
const FRAMES_PER_SECOND = 12;
/** How long each pose is held, and how far the picture sways, so it reads as a camera and not a still. */
const SWAY_SECONDS = 7;
const SWAY = 0.03;

/** A camera that only ever sees our two sample people. Each press of the shutter finds them in a new pose. */
export async function openSampleCamera(): Promise<Camera> {
  const poses = await Promise.all(
    (await samplePhotos()).map(({ left, right }) =>
      Promise.all([createImageBitmap(left), createImageBitmap(right)]),
    ),
  );
  let taken = 0;
  const { canvas, pen } = createCanvas(PREVIEW.width, PREVIEW.height);

  const paint = (target: HTMLCanvasElement, to: CanvasRenderingContext2D, zoom: number) => {
    const pose = poses[taken % poses.length];
    if (!pose) return;
    const { width, height } = target;
    to.save();
    to.translate(width / 2, height / 2);
    to.scale(zoom, zoom);
    to.drawImage(pose[0], -width / 2, -height / 2, width / 2, height);
    to.drawImage(pose[1], 0, -height / 2, width / 2, height);
    to.restore();
  };
  const zoomNow = () =>
    1 + SWAY + SWAY * Math.sin((performance.now() / 1000 / SWAY_SECONDS) * Math.PI * 2);

  paint(canvas, pen, zoomNow());
  const timer = setInterval(() => paint(canvas, pen, zoomNow()), 1000 / FRAMES_PER_SECOND);
  const stream = canvas.captureStream(FRAMES_PER_SECOND);

  return {
    stream,
    facing: "front",
    mirrored: false,
    async capture({ aspect, height }) {
      const still = createCanvas(height * aspect, height);
      paint(still.canvas, still.pen, zoomNow());
      taken += 1;
      return toJpeg(still.canvas);
    },
    stop() {
      clearInterval(timer);
      for (const track of stream.getTracks()) track.stop();
    },
  };
}
