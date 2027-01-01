import { useCallback, useState } from "react";

export interface BoothPreferences {
  readonly sound: boolean;
  /** Turning the screen white at the shutter. Off swaps it for a pulse around the frame. */
  readonly flash: boolean;
  /** Eye-level marks and the pose outline over the preview. */
  readonly guide: boolean;
  /** Advice from this device's own camera. Off until asked for, because it is a download. */
  readonly coach: boolean;
}

const STORAGE_KEY = "side-by-side.booth-preferences";

/** Comfort settings for this device. Never sent to the other person. */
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
    coach: false,
  };
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { ...defaults, ...onlyBooleans(stored) };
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

function onlyBooleans(stored: unknown): Partial<BoothPreferences> {
  if (typeof stored !== "object" || stored === null) return {};
  return Object.fromEntries(
    Object.entries(stored).filter(
      ([key, value]) =>
        ["sound", "flash", "guide", "coach"].includes(key) && typeof value === "boolean",
    ),
  );
}
