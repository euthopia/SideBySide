import { Link2 } from "lucide-react";
import { lazy, Suspense } from "react";
import { Link } from "wouter";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { ButtonLink, ScreenTitle } from "../../ui/index.ts";
import styles from "./HomeScreen.module.css";
import { ReturnToBooth } from "./ReturnToBooth.tsx";
import { ReturnToHeart } from "./ReturnToHeart.tsx";
import { TodayWith } from "./TodayWith.tsx";
import { TwoRooms } from "./TwoRooms.tsx";

const BelowTheFold = lazy(() => import("./BelowTheFold.tsx"));

export default function HomeScreen() {
  return (
    <div className={styles.home}>
      <PlacesBar over="photo" />
      <main>
        <section className={styles.opening} data-theme="booth">
          <div className={styles.rooms}>
            <TwoRooms />
          </div>
          <div className={styles.offer}>
            <ScreenTitle title="Two cities, one strip." className={styles.brandLine} />
            <p className={styles.promise}>
              Take four photos together, wherever you are.{" "}
              <span>Two cameras, one countdown, nothing to download.</span>
            </p>
            <div className={styles.returns}>
              <ReturnToBooth />
              <TodayWith />
              <ReturnToHeart />
            </div>
            <div className={styles.actions}>
              <ButtonLink to="/invite" icon={<Link2 size={20} strokeWidth={1.5} aria-hidden />}>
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
      <footer className={styles.footer}>
        <p>Private by default. You decide together what gets shared.</p>
        <nav aria-label="More">
          <Link href="/privacy">Privacy</Link>
          <Link href="/report">Report a problem</Link>
        </nav>
      </footer>
    </div>
  );
}
