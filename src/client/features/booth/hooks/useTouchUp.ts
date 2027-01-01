import { useEffect, useRef, useState } from "react";
import type { Camera } from "../../../booth/contracts.ts";
import { type TouchUpLevel, touchUp } from "../../../camera/index.ts";
import type { CameraState } from "./useCamera.ts";

interface TouchedUp {
  readonly from: Camera;
  readonly camera: Camera;
}

/**
 * Swaps an open camera for its touched-up version. Until that is ready, and whenever a device cannot
 * manage it, the plain camera stays on.
 */
export function useTouchUp(
  state: CameraState,
  level: TouchUpLevel | "off",
  onFailed: () => void,
): CameraState {
  const original = state.status === "ready" ? state.camera : null;
  const isOn = level !== "off";
  const latestLevel = useRef<TouchUpLevel>("soft");
  if (level !== "off") latestLevel.current = level;
  const [touched, setTouched] = useState<TouchedUp | null>(null);

  useEffect(() => {
    if (!original || !isOn) return;
    let closed = false;
    let camera: Camera | null = null;
    touchUp(original, () => latestLevel.current, onFailed).then((ready) => {
      if (closed) return ready.stop();
      camera = ready;
      setTouched({ from: original, camera: ready });
    }, onFailed);
    return () => {
      closed = true;
      setTouched(null);
      camera?.stop();
    };
  }, [original, isOn, onFailed]);

  const isCurrent = touched !== null && touched.from === original && isOn;
  return isCurrent ? { status: "ready", camera: touched.camera } : state;
}
