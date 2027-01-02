import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  type Coaching,
  loadBodyReader,
  type Mark,
  markFor,
  type Place,
  PoseCoach,
} from "../../../coach/index.ts";
import type { CameraState } from "./useCamera.ts";

export interface PoseCoaching {
  readonly mark: Mark;
  readonly coaching: Coaching;
}

interface PoseCoachOptions {
  readonly active: boolean;
  readonly camera: CameraState;
  readonly promptId: string | undefined;
  readonly place: Place;
  /** Width over height, for a whole picture that is not the usual shape. */
  readonly aspect?: number;
}

const nothing = () => () => undefined;
const LOADING: Coaching = { kind: "loading" };

/** Advice for the pose on show. Null while coaching is off or the camera is not open. */
export function usePoseCoach(options: PoseCoachOptions): PoseCoaching | null {
  const { active, promptId = "", place, aspect } = options;
  const camera = active && options.camera.status === "ready" ? options.camera.camera : null;
  const mark = useMemo(() => markFor(promptId, place, aspect), [promptId, place, aspect]);
  const latestMark = useRef(mark);
  const [coach, setCoach] = useState<PoseCoach | null>(null);

  useEffect(() => {
    if (!camera) return;
    const next = new PoseCoach(camera, latestMark.current, loadBodyReader);
    setCoach(next);
    return () => {
      next.close();
      setCoach(null);
    };
  }, [camera]);

  useEffect(() => {
    latestMark.current = mark;
    coach?.aimFor(mark);
  }, [coach, mark]);

  const coaching = useSyncExternalStore(coach?.subscribe ?? nothing, () => coach?.get() ?? LOADING);
  return camera ? { mark, coaching } : null;
}
