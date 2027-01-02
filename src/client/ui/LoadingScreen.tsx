import styles from "./LoadingScreen.module.css";
import { MeetingHeart } from "./MeetingHeart.tsx";
import { ScreenTitle } from "./ScreenTitle.tsx";

interface LoadingScreenProps {
  /** What is on its way. Names the tab too. Left out while the page itself is still unknown. */
  readonly title?: string;
  /** Dark while a camera or a strip is coming, so the room doesn't blink. */
  readonly inBooth?: boolean;
}

export function LoadingScreen({ title, inBooth = false }: LoadingScreenProps) {
  return (
    <main className={styles.loading} data-theme={inBooth ? "booth" : undefined} aria-busy="true">
      <MeetingHeart />
      {title && <ScreenTitle title={title} className={styles.title} />}
    </main>
  );
}
