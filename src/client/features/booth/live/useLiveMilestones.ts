import type { LiveSnapshot } from "../../../booth/contracts.ts";
import type { CameraState } from "../hooks/useCamera.ts";
import { useMilestone } from "../hooks/useMilestone.ts";

export function useLiveMilestones({ room }: LiveSnapshot, camera: CameraState): void {
  useMilestone(camera.status === "ready", "camera_ready", "live");
  useMilestone(camera.status === "failed", "camera_failed", "live");
  useMilestone(Boolean(room?.people.host && room.people.guest), "both_present", "live");
  useMilestone(room?.phase === "finished", "live_finished", "live");
}
