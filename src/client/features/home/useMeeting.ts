import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { filmAfter, type Look, lookIn, ORIGINAL_LOOK } from "./looks.ts";

/** How far a finger travels to pull them all the way apart. */
const REACH = 150;
/** Less than this was a tap or a slip, and nothing happens when they close again. */
const FAR_ENOUGH = 0.3;
const INTRO_MS = 1_100;
/** As long as the two take to slide together, in the stylesheet. */
const CLOSING_MS = 620;

export interface Meeting {
  /** 1 when the rooms are apart, 0 when the halves touch. */
  readonly apart: number;
  readonly held: boolean;
  readonly look: Look;
  /** How many times they have met. Each one flashes and prints. */
  readonly prints: number;
  readonly handlers: {
    readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    readonly onPointerMove: (event: PointerEvent<HTMLElement>) => void;
    readonly onPointerUp: () => void;
    readonly onPointerCancel: () => void;
  };
}

/** Two halves that want to be together. Pull them apart and they come back, each time on a new film. */
export function useMeeting(isStill: boolean): Meeting {
  const [apart, setApart] = useState(isStill ? 0 : 1);
  const [held, setHeld] = useState(false);
  const [look, setLook] = useState<Look>(ORIGINAL_LOOK);
  const [prints, setPrints] = useState(isStill ? 1 : 0);
  const from = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const after = useCallback((ms: number, act: () => void) => {
    timers.current.push(setTimeout(act, ms));
  }, []);

  const close = useCallback(
    (wasFar: boolean, next: Promise<Look>) => {
      setApart(0);
      if (!wasFar) return;
      after(CLOSING_MS, () => {
        setPrints((count) => count + 1);
        // The flash covers the change. If a film can't be developed, they simply meet again as they are.
        next.then(setLook, () => undefined);
      });
    },
    [after],
  );

  useEffect(() => {
    if (!isStill) after(INTRO_MS, () => close(true, Promise.resolve(ORIGINAL_LOOK)));
    return () => {
      for (const timer of timers.current) clearTimeout(timer);
      timers.current = [];
    };
  }, [isStill, after, close]);

  const nextLook = () => lookIn(filmAfter(look.film));
  const release = () => {
    if (!held) return;
    setHeld(false);
    close(apart > FAR_ENOUGH, nextLook());
  };

  return {
    apart,
    held,
    look,
    prints,
    handlers: {
      onPointerDown: (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        from.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
        setHeld(true);
        // Developed while they are still being pulled, so it is ready by the time they meet.
        void nextLook().catch(() => undefined);
      },
      onPointerMove: (event) => {
        if (held) setApart(Math.min(Math.abs(event.clientX - from.current) / REACH, 1));
      },
      onPointerUp: release,
      onPointerCancel: release,
    },
  };
}
