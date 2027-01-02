import { Link2 } from "lucide-react";
import { lazy, Suspense } from "react";
import { Link } from "wouter";
import { Wordmark } from "../../art/index.ts";
import { ButtonLink, ScreenTitle } from "../../ui/index.ts";
import { BoothFront } from "./BoothFront.tsx";
import styles from "./HomeScreen.module.css";
import { HowItWorks } from "./HowItWorks.tsx";
import { ReturnToBooth } from "./ReturnToBooth.tsx";
import { ReturnToHeart } from "./ReturnToHeart.tsx";
import { TodayWith } from "./TodayWith.tsx";
import { Ways } from "./Ways.tsx";

const Studio = lazy(() => import("../studio/Studio.tsx"));

export default function HomeScreen() {
  return (
    <div className={styles.home}>
      <div className={styles.opening} data-theme="booth">
        <header className={styles.bar}>
          <Wordmark className={styles.wordmark} />
          <nav aria-label="About" className={styles.links}>
            <a href="#how-it-works">How it works</a>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </header>
        <main className={styles.main}>
          <div className={styles.front}>
            <BoothFront />
          </div>
          <div className={styles.offer}>
            <ScreenTitle title="Two cities, one strip." className={styles.brandLine} />
            <p className={styles.promise}>
              Take four photos together, wherever you are.{" "}
              <span>Two cameras, one countdown, nothing to download.</span>
            </p>
            <TodayWith />
            <ReturnToBooth />
            <ReturnToHeart />
            <div className={styles.actions}>
              <ButtonLink to="/invite" icon={<Link2 size={20} strokeWidth={1.5} aria-hidden />}>
                Invite someone
              </ButtonLink>
              <ButtonLink to="/solo" variant="secondary">
                Use one phone
              </ButtonLink>
              <ButtonLink to="/code" variant="secondary">
                Have a code?
              </ButtonLink>
            </div>
          </div>
        </main>
      </div>
      <Ways />
      <section className={styles.papers} data-theme="booth" aria-labelledby="papers-title">
        <h2 id="papers-title">Pick your film and paper</h2>
        <div className={styles.studio}>
          <Suspense>
            <Studio />
          </Suspense>
        </div>
      </section>
      <HowItWorks />
      <footer className={styles.footer} data-theme="booth">
        <Wordmark className={styles.footerMark} />
        <nav aria-label="More">
          <Link href="/privacy">Privacy</Link>
          <Link href="/report">Report a problem</Link>
        </nav>
      </footer>
    </div>
  );
}
