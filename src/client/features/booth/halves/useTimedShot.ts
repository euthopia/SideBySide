import { type CountdownSeconds, HALF_ASPECT } from "@shared/booth/vocabulary.ts";
import { useEffect, useEffectEvent, useState } from "react";
import type { Camera } from "../../../booth/contracts.ts";
import { fireAt, MAX_LATENESS_MS } from "../../../camera/index.ts";

/** Time to read the pose before the first number. */
const POSE_MS = 1_200;
export const now = (): number => performance.now();

interface TimedShotOptions {
  readonly camera: Camera | null;
  readonly countdown: CountdownSeconds;
  /** In pixels. */
  readonly height: number;
  readonly onTaken: (photo: Blob) => void;
}

/** One photo on a timer, for a picture that nobody else has to be ready for. */
export function useTimedShot({ camera, countdown, height, onTaken }: TimedShotOptions) {
  const [shotAt, setShotAt] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const expose = useEffectEvent(async (lateness: number) => {
    try {
      if (!camera || lateness > MAX_LATENESS_MS) throw new Error("The shutter was missed");
      onTaken(await camera.capture({ aspect: HALF_ASPECT, height }));
    } catch {
      setFailed(true);
      setShotAt(null);
    }
  });

  useEffect(() => {
    if (shotAt === null) return;
    return fireAt(now, shotAt, (lateness) => void expose(lateness));
  }, [shotAt]);

  return {
    /** When the shutter goes, or null while lining up. */
    shotAt,
    failed,
    start: () => {
      setFailed(false);
      setShotAt(now() + POSE_MS + countdown * 1000);
    },
    cancel: () => setShotAt(null),
  };
}
