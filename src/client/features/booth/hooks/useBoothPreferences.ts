import { PACES, type Pace } from "@shared/booth/vocabulary.ts";
import { useCallback, useState } from "react";
import * as v from "valibot";

export const TOUCH_UPS = ["off", "soft", "more"] as const;
export type TouchUp = (typeof TOUCH_UPS)[number];

export interface BoothPreferences {
  readonly sound: boolean;
  /** Turning the screen white at the shutter. Off swaps it for a pulse around the frame. */
  readonly flash: boolean;
  /** Eye-level marks and the pose outline over the preview. */
  readonly guide: boolean;
  /** Lines in thirds over the picture, for lining things up. */
  readonly grid: boolean;
  /** Mirrors the pose outline, for the other hand. */
  readonly flipGuide: boolean;
  /** Whether one phone stops after each photo or goes on by itself. */
  readonly pace: Pace;
  /** Advice from this device's own camera. Off until asked for, because it is a download. */
  readonly coach: boolean;
  /** The phone's own voice reads each pose and number. */
  readonly voice: boolean;
  /** Smoother skin in the preview and the print. The partner sees it too. */
  readonly touchUp: TouchUp;
}

const STORAGE_KEY = "side-by-side.booth-preferences";

/** Choices saved by an older version, or damaged ones, fall back to the defaults. */
const storedPreferences = v.object({
  sound: v.exactOptional(v.boolean()),
  flash: v.exactOptional(v.boolean()),
  guide: v.exactOptional(v.boolean()),
  grid: v.exactOptional(v.boolean()),
  flipGuide: v.exactOptional(v.boolean()),
  pace: v.exactOptional(v.picklist(PACES)),
  voice: v.exactOptional(v.boolean()),
  coach: v.exactOptional(v.boolean()),
  touchUp: v.exactOptional(v.picklist(TOUCH_UPS)),
});

/** Settings for this device. Never sent to the other person. */
export function useBoothPreferences() {
  const [preferences, setPreferences] = useState(readPreferences);

  const change = useCallback((next: Partial<BoothPreferences>) => {
    setPreferences((current) => {
      const merged = { ...current, ...next };
      writePreferences(merged);
      return merged;
    });
  }, []);

  return { preferences, change };
}

function readPreferences(): BoothPreferences {
  const defaults: BoothPreferences = {
    sound: true,
    flash: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    guide: true,
    grid: true,
    flipGuide: false,
    pace: "step",
    coach: false,
    voice: false,
    touchUp: "off",
  };
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    const parsed = v.safeParse(storedPreferences, stored);
    return parsed.success ? { ...defaults, ...parsed.output } : defaults;
  } catch {
    return defaults;
  }
}

function writePreferences(preferences: BoothPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Private browsing can refuse storage. The choice still holds until the page closes.
  }
}
