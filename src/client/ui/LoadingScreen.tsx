import { Button } from "./Button.tsx";
import styles from "./LoadingScreen.module.css";
import { MeetingHeart } from "./MeetingHeart.tsx";
import { ScreenTitle } from "./ScreenTitle.tsx";

interface LoadingScreenProps {
  /** What is on its way. Names the tab too. Left out while the page itself is still unknown. */
  readonly title?: string;
  /** Dark while a camera or a strip is coming, so the room doesn't blink. */
  readonly inBooth?: boolean;
  /** Offered once it takes longer than it should. */
  readonly onLeave?: () => void;
}

export function LoadingScreen({ title, inBooth = false, onLeave }: LoadingScreenProps) {
  return (
    <main className={styles.loading} data-theme={inBooth ? "booth" : undefined} aria-busy="true">
      <MeetingHeart />
      {title && <ScreenTitle title={title} className={styles.title} />}
      {onLeave && (
        <div className={styles.leave}>
          <Button variant="quiet" onClick={onLeave}>
            Leave
          </Button>
        </div>
      )}
    </main>
  );
}
