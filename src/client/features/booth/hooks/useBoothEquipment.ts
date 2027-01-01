import { type BoothFeedback, useBoothFeedback } from "./useBoothFeedback.ts";
import { type BoothPreferences, useBoothPreferences } from "./useBoothPreferences.ts";
import { type CameraControl, useCamera } from "./useCamera.ts";
import { useWakeLock } from "./useWakeLock.ts";

/** What every booth needs around its session: a camera, sounds, comfort settings, a lit screen. */
export interface BoothEquipment {
  readonly camera: CameraControl;
  readonly feedback: BoothFeedback;
  readonly preferences: BoothPreferences;
  changePreferences(change: Partial<BoothPreferences>): void;
}

export function useBoothEquipment(options: { readonly cameraWanted: boolean }): BoothEquipment {
  const { preferences, change } = useBoothPreferences();
  const camera = useCamera(options.cameraWanted);
  const feedback = useBoothFeedback(preferences.sound);
  useWakeLock();
  return { camera, feedback, preferences, changePreferences: change };
}
