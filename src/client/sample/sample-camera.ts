import { FRAME_ASPECT } from "@shared/booth/vocabulary.ts";
import type { Camera } from "../booth/contracts.ts";
import { takeStill } from "../camera/index.ts";
import { createCanvas, release } from "../strip/index.ts";
import { samplePictures } from "./sample-poses.ts";

const PREVIEW = { width: 960, height: 720 } as const;
const FRAMES_PER_SECOND = 12;
/** How long each pose is held, and how far the picture sways, so it reads as a camera and not a still. */
const SWAY_SECONDS = 7;
const SWAY = 0.03;

/**
 * A camera that only ever sees our sample person, in the pose being asked for. A pose there is no
 * picture of gets one of the others.
 */
export async function openSampleCamera(promptNow: () => string | undefined): Promise<Camera> {
  const pictures = await samplePictures();
  const others = [...pictures.values()];
  const { canvas, pen } = createCanvas(PREVIEW.width, PREVIEW.height);
  let taken = 0;

  const paint = (target: HTMLCanvasElement, to: CanvasRenderingContext2D, zoom: number) => {
    const picture = pictures.get(promptNow() ?? "") ?? others[taken % others.length];
    if (!picture) return;
    const { width, height } = target;
    to.save();
    to.translate(width / 2, height / 2);
    to.scale(zoom, zoom);
    to.drawImage(picture, -width / 2, -height / 2, width, height);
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
      const still = createCanvas(height * FRAME_ASPECT, height);
      paint(still.canvas, still.pen, zoomNow());
      taken += 1;
      const { canvas: image } = still;
      const { width } = image;
      const photo = takeStill({ image, width, height, mirrored: false }, { aspect, height });
      return photo.finally(() => release(image));
    },
    stop() {
      clearInterval(timer);
      for (const track of stream.getTracks()) track.stop();
    },
  };
}
