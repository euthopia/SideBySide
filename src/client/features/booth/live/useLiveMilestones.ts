import type { RoomStep } from "@shared/ledger/protocol.ts";
import { track } from "../../../api/index.ts";
import type { LiveSnapshot } from "../../../booth/contracts.ts";
import type { CameraState } from "../hooks/useCamera.ts";
import { useMilestone } from "../hooks/useMilestone.ts";

export function useLiveMilestones(
  { room }: LiveSnapshot,
  camera: CameraState,
  countStep: (step: RoomStep) => void,
): void {
  useMilestone(camera.status === "ready", () => track({ name: "camera_ready", mode: "live" }));
  useMilestone(camera.status === "failed", () => track({ name: "camera_failed", mode: "live" }));
  useMilestone(Boolean(room?.people.host && room.people.guest), () => countStep("both_present"));
  useMilestone(room?.phase === "finished", () => countStep("live_finished"));
}
