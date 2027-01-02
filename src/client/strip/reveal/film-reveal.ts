import { BufferTarget, CanvasSource, Mp4OutputFormat, Output } from "mediabunny";
import { createProjector, type Props } from "./paint.ts";
import { VIDEO_BITRATE } from "./support.ts";
import { FRAMES_PER_SECOND, REVEAL_SECONDS, sceneAt } from "./timeline.ts";

/** Draws the film frame by frame, as fast as this phone can, and returns a silent MP4. */
export async function filmReveal(props: Props): Promise<Blob> {
  const projector = createProjector(props);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const film = new CanvasSource(projector.canvas, { codec: "avc", bitrate: VIDEO_BITRATE });
  output.addVideoTrack(film, { frameRate: FRAMES_PER_SECOND });
  await output.start();
  for (let frame = 0; frame < REVEAL_SECONDS * FRAMES_PER_SECOND; frame += 1) {
    const at = frame / FRAMES_PER_SECOND;
    projector.show(sceneAt(at, props.photos.length));
    // Waits while the encoder is behind, which also lets the page stay responsive.
    await film.add(at, 1 / FRAMES_PER_SECOND);
  }
  await output.finalize();
  if (!target.buffer) throw new Error("The video came out empty");
  return new Blob([target.buffer], { type: "video/mp4" });
}
