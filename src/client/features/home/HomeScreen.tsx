import { Link2 } from "lucide-react";
import { lazy, Suspense } from "react";
import { Link } from "wouter";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import camera from "../../assets/home/camera.webp";
import cherries from "../../assets/home/cherries.webp";
import heart from "../../assets/home/halo.webp";
import bow from "../../assets/home/sailor-bow.webp";
import { ButtonLink, ScreenTitle } from "../../ui/index.ts";
import styles from "./HomeScreen.module.css";
import { PeelSticker } from "./PeelSticker.tsx";
import { ReturnToBooth } from "./ReturnToBooth.tsx";
import { ReturnToHeart } from "./ReturnToHeart.tsx";
import { TodayWith } from "./TodayWith.tsx";
import { TwoRooms } from "./TwoRooms.tsx";

/** The first screen does without the rest when it can’t be had. */
const BelowTheFold = lazy(() =>
  import("./BelowTheFold.tsx").catch(() => ({ default: () => <></> })),
);

export default function HomeScreen() {
  return (
    <div className={styles.home}>
      <PlacesBar over="cherry" />
      <main>
        <section className={styles.opening} data-theme="cherry">
          <div className={styles.print}>
            <TwoRooms />
            <PeelSticker picture={bow} className={styles.bow} />
            <PeelSticker picture={cherries} className={styles.cherries} />
            <PeelSticker picture={heart} className={styles.heart} />
            <PeelSticker picture={camera} className={styles.camera} />
          </div>
          <div className={styles.offer}>
            <ScreenTitle title="Two cities, one strip." className={styles.brandLine} />
            <p className={styles.promise}>
              A live photobooth for two. <span>Two cameras, one countdown, wherever you are.</span>
            </p>
            <div className={styles.returns}>
              <ReturnToBooth />
              <TodayWith />
              <ReturnToHeart />
            </div>
            <div className={styles.actions}>
              <ButtonLink to="/invite" icon={<Link2 size={20} strokeWidth={2} aria-hidden />}>
                Invite someone
              </ButtonLink>
              <ButtonLink to="/solo" variant="secondary">
                Use one phone
              </ButtonLink>
            </div>
            <p className={styles.reassurance}>Free, no account, private by default</p>
          </div>
        </section>
        <Suspense fallback={<div className={styles.below} />}>
          <BelowTheFold />
        </Suspense>
      </main>
      <footer className={styles.footer} data-theme="cherry">
        <p>Private by default. You decide together what gets shared.</p>
        <nav aria-label="More">
          <Link href="/wardrobe">Pip and Fig’s wardrobe</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/report">Report a problem</Link>
        </nav>
      </footer>
    </div>
  );
}
