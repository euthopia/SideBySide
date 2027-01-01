import { useEffect, useMemo, useRef } from "react";
import { type BoothSounds, createBoothSounds } from "./booth-sounds.ts";

export interface BoothFeedback {
  tick(): void;
  shutter(): void;
  knock(): void;
  /** Returns a way to silence the printer early. */
  print(): () => void;
}

const silence = () => undefined;

/** Small sounds and taps of vibration. Muted by the sound preference; absent where unsupported. */
export function useBoothFeedback(audible: boolean): BoothFeedback {
  const sounds = useRef<BoothSounds | null>(null);

  useEffect(() => {
    if (!audible || !("AudioContext" in window)) return;
    const opened = createBoothSounds();
    sounds.current = opened;
    return () => {
      sounds.current = null;
      opened.close();
    };
  }, [audible]);

  return useMemo(
    () => ({
      tick: () => {
        sounds.current?.tick();
        vibrate(12);
      },
      shutter: () => {
        sounds.current?.shutter();
        vibrate(40);
      },
      knock: () => {
        sounds.current?.knock();
        vibrate([30, 80, 30]);
      },
      print: () => sounds.current?.print() ?? silence,
    }),
    [],
  );
}

function vibrate(pattern: number | number[]): void {
  if ("vibrate" in navigator) navigator.vibrate(pattern);
}
