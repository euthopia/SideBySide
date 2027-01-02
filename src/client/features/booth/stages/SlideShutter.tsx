import { Camera } from "lucide-react";
import { useRef } from "react";
import { useSideways } from "../hooks/useSideways.ts";
import styles from "./SlideShutter.module.css";

/** How far along is far enough to mean it. */
const FAR_ENOUGH = 0.8;

interface SlideShutterProps {
  readonly children: string;
  readonly disabled?: boolean;
  readonly onShoot: () => void;
}

/**
 * The lever that winds the film. Slid across, it takes the photo. A tap or the Enter key does the same,
 * because not everybody can slide.
 */
export function SlideShutter({ children, disabled = false, onShoot }: SlideShutterProps) {
  const button = useRef<HTMLButtonElement>(null);
  const place = (slid: number, isHeld: boolean) => {
    button.current?.style.setProperty("--slid", String(slid));
    button.current?.toggleAttribute("data-held", isHeld);
  };
  /** From 0 to 1. The knob is as wide as the lever is high, and stops at the other end. */
  const along = (distance: number, width: number): number => {
    const length = width - (button.current?.offsetHeight ?? 0);
    return Math.min(Math.max(distance / Math.max(length, 1), 0), 1);
  };
  const { hasSlid, handlers } = useSideways({
    onMove: (distance, width) => place(along(distance, width), true),
    onEnd: (distance, width) => {
      const isMeant = distance !== null && along(distance, width) >= FAR_ENOUGH;
      place(0, false);
      // It may have been switched off under the finger, such as when the connection goes.
      if (!isMeant || button.current?.matches(":disabled")) return;
      navigator.vibrate?.(12);
      onShoot();
    },
  });
  return (
    <button
      ref={button}
      type="button"
      className={styles.shutter}
      disabled={disabled}
      {...handlers}
      onClick={({ detail }) => {
        if (detail === 0 || !hasSlid()) onShoot();
      }}
    >
      <span className={styles.track} aria-hidden>
        <span className={styles.wound} />
        <span className={styles.knob}>
          <Camera size={22} strokeWidth={1.75} />
        </span>
      </span>
      <span className={styles.label}>{children}</span>
    </button>
  );
}
