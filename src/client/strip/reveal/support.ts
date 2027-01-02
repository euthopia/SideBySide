import { SCREEN } from "./screen.ts";
import { FRAMES_PER_SECOND } from "./timeline.ts";

/** Around 12 MB for the whole film, which every messaging app accepts. */
export const VIDEO_BITRATE = 12_000_000;

/** H.264, because Instagram and TikTok take nothing else from every phone. */
const CODEC = "avc1.640028";

/** Whether this browser can write the film. Older ones can't, and are never offered it. */
export async function canFilmReveal(): Promise<boolean> {
  if (!("VideoEncoder" in window)) return false;
  try {
    const { supported } = await VideoEncoder.isConfigSupported({
      codec: CODEC,
      ...SCREEN,
      bitrate: VIDEO_BITRATE,
      framerate: FRAMES_PER_SECOND,
    });
    return supported === true;
  } catch {
    return false;
  }
}
