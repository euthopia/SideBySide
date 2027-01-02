import { useCallback, useEffect, useState } from "react";
import type { Camera, CameraFault, Facing } from "../../../booth/contracts.ts";
import { CameraError, openCamera } from "../../../camera/index.ts";

export type CameraState =
  | { readonly status: "off" }
  | { readonly status: "opening" }
  | { readonly status: "ready"; readonly camera: Camera }
  | { readonly status: "failed"; readonly fault: CameraFault };

export type OpenCamera = typeof openCamera;

export interface CameraControl {
  readonly state: CameraState;
  readonly facing: Facing;
  switchFacing(): void;
  retry(): void;
}

/**
 * Holds the one open camera. The previous one is stopped before the next is opened, because most
 * phones refuse to run both.
 */
export function useCamera(wanted: boolean, open: OpenCamera = openCamera): CameraControl {
  const [facing, setFacing] = useState<Facing>("front");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CameraState>({ status: wanted ? "opening" : "off" });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt opens the camera again.
  useEffect(() => {
    if (!wanted) {
      setState({ status: "off" });
      return;
    }
    let closed = false;
    let camera: Camera | null = null;
    setState({ status: "opening" });

    open({ facing }).then(
      (opened) => {
        if (closed) return opened.stop();
        camera = opened;
        // Another app, or the system, can take the camera away while the booth is open.
        opened.stream.getVideoTracks()[0]?.addEventListener("ended", () => {
          if (!closed) setState({ status: "failed", fault: "busy" });
        });
        setState({ status: "ready", camera: opened });
      },
      (error: unknown) => {
        if (closed) return;
        setState({
          status: "failed",
          fault: error instanceof CameraError ? error.fault : "unsupported",
        });
      },
    );

    return () => {
      closed = true;
      camera?.stop();
    };
  }, [wanted, facing, attempt, open]);

  const switchFacing = useCallback(
    () => setFacing((current) => (current === "front" ? "rear" : "front")),
    [],
  );
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  return { state, facing, switchFacing, retry };
}
