import { useCallback, useMemo } from "react";
import { canTouchUp } from "../../../camera/index.ts";
import { useIsOn } from "../../../switches/index.ts";
import { type BoothFeedback, useBoothFeedback } from "./useBoothFeedback.ts";
import { type BoothPreferences, useBoothPreferences } from "./useBoothPreferences.ts";
import { type CameraControl, type OpenCamera, useCamera } from "./useCamera.ts";
import { useTouchUp } from "./useTouchUp.ts";
import { useWakeLock } from "./useWakeLock.ts";

/** What every booth needs around its session: a camera, sounds, comfort settings, a lit screen. */
export interface BoothEquipment {
  readonly camera: CameraControl;
  readonly feedback: BoothFeedback;
  readonly preferences: BoothPreferences;
  /** What this person may turn on. The owner can withdraw either one. */
  readonly offers: { readonly coach: boolean; readonly touchUp: boolean };
  changePreferences(change: Partial<BoothPreferences>): void;
}

interface BoothEquipmentOptions {
  readonly cameraWanted: boolean;
  /** Something other than this device's camera, for trying the booth without one. */
  readonly openCamera?: OpenCamera | undefined;
}

export function useBoothEquipment({
  cameraWanted,
  openCamera,
}: BoothEquipmentOptions): BoothEquipment {
  const { preferences: chosen, change } = useBoothPreferences();
  const coach = useIsOn("coach");
  const touchUp = useIsOn("touch-up") && canTouchUp();
  const offers = useMemo(() => ({ coach, touchUp }), [coach, touchUp]);
  const preferences = useMemo<BoothPreferences>(
    () => ({
      ...chosen,
      coach: coach && chosen.coach,
      touchUp: touchUp ? chosen.touchUp : "off",
    }),
    [chosen, coach, touchUp],
  );
  const control = useCamera(cameraWanted, openCamera);
  const turnOffTouchUp = useCallback(() => change({ touchUp: "off" }), [change]);
  const state = useTouchUp(control.state, preferences.touchUp, turnOffTouchUp);
  const camera = useMemo(() => ({ ...control, state }), [control, state]);
  const feedback = useBoothFeedback(preferences.sound);
  useWakeLock();
  return { camera, feedback, preferences, offers, changePreferences: change };
}
