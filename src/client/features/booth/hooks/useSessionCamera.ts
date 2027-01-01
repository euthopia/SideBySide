import { useEffect } from "react";
import type { LiveSession, SoloSession } from "../../../booth/contracts.ts";
import type { CameraState } from "./useCamera.ts";

/** Hands each newly opened camera to the session. */
export function useSessionCamera(session: LiveSession | SoloSession, state: CameraState): void {
  const camera = state.status === "ready" ? state.camera : null;
  const { useCamera: handOver } = session;
  useEffect(() => {
    if (camera) handOver(camera);
  }, [handOver, camera]);
}
