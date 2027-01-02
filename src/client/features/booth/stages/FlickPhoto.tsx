import { type ReactNode, useRef } from "react";
import { useSideways } from "../hooks/useSideways.ts";
import styles from "./FlickPhoto.module.css";

/** How much of its own width a photo is moved by before letting go of it means something. */
const FAR_ENOUGH = 0.25;

interface FlickPhotoProps {
  /** Null while that leads nowhere. */
  readonly onRetake: (() => void) | null;
  readonly onKeep: (() => void) | null;
  readonly children: ReactNode;
}

/** A print on the table: pushed away to the left to take it again, or to the right to keep it. */
export function FlickPhoto({ onRetake, onKeep, children }: FlickPhotoProps) {
  const photo = useRef<HTMLDivElement>(null);
  const put = (pushed: number, isHeld: boolean) => {
    photo.current?.style.setProperty("--pushed", String(pushed));
    photo.current?.toggleAttribute("data-held", isHeld);
  };
  const { handlers } = useSideways({
    onMove: (distance, width) => {
      const pushed = distance / width;
      // It hardly gives way in a direction that leads nowhere.
      put((pushed < 0 ? onRetake : onKeep) ? pushed : pushed / 6, true);
    },
    onEnd: (distance, width) => {
      const pushed = (distance ?? 0) / width;
      put(0, false);
      if (pushed >= FAR_ENOUGH) onKeep?.();
      else if (pushed <= -FAR_ENOUGH) onRetake?.();
    },
  });
  return (
    <div ref={photo} className={styles.photo} {...handlers}>
      {children}
      <span className={styles.again} aria-hidden>
        Again
      </span>
      <span className={styles.keep} aria-hidden>
        Keep
      </span>
    </div>
  );
}
