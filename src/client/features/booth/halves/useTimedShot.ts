import { type CountdownSeconds, HALF_ASPECT, PREPARE_MS } from "@shared/booth/vocabulary.ts";
import { useEffect, useEffectEvent, useState } from "react";
import type { Camera } from "../../../booth/contracts.ts";
import { ASLEEP_MS, fireAt } from "../../../camera/index.ts";

export const now = (): number => performance.now();

interface TimedShotOptions {
  readonly camera: Camera | null;
  readonly countdown: CountdownSeconds;
  /** In pixels. */
  readonly height: number;
  /** Width over height. A half unless it says otherwise. */
  readonly aspect?: number;
  readonly onTaken: (photo: Blob) => void;
}

/** One photo on a timer, for a picture that nobody else has to be ready for. */
export function useTimedShot({
  camera,
  countdown,
  height,
  aspect = HALF_ASPECT,
  onTaken,
}: TimedShotOptions) {
  const [shotAt, setShotAt] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const expose = useEffectEvent(async (lateness: number) => {
    try {
      if (!camera || lateness > ASLEEP_MS) throw new Error("The shutter was missed");
      onTaken(await camera.capture({ aspect, height }));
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
      setShotAt(now() + PREPARE_MS + countdown * 1000);
    },
    cancel: () => setShotAt(null),
  };
}
