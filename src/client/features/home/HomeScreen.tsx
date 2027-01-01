import { Link2 } from "lucide-react";
import { Link } from "wouter";
import { Wordmark } from "../../art/index.ts";
import { ButtonLink, ScreenTitle } from "../../ui/index.ts";
import { EveryDay } from "./EveryDay.tsx";
import styles from "./HomeScreen.module.css";
import { HowItWorks } from "./HowItWorks.tsx";
import { ReturnToBooth } from "./ReturnToBooth.tsx";
import { ReturnToHeart } from "./ReturnToHeart.tsx";
import { TapedPhoto } from "./TapedPhoto.tsx";
import { TodayWith } from "./TodayWith.tsx";

export default function HomeScreen() {
  return (
    <div className={styles.home}>
      <div className={styles.opening}>
        <header className={styles.bar}>
          <Wordmark className={styles.wordmark} />
          <nav aria-label="About" className={styles.links}>
            <a href="#how-it-works">How it works</a>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </header>
        <main className={styles.main}>
          <div className={styles.photo}>
            <TapedPhoto />
          </div>
          <div className={styles.offer}>
            <TodayWith />
            <ReturnToBooth />
            <ReturnToHeart />
            <ScreenTitle title="Two cities, one strip." className={styles.brandLine} />
            <div className={styles.actions}>
              <ButtonLink to="/invite" icon={<Link2 size={20} strokeWidth={1.5} aria-hidden />}>
                Invite someone
              </ButtonLink>
              <ButtonLink to="/solo" variant="secondary">
                Use one phone
              </ButtonLink>
              <ButtonLink to="/code" variant="quiet">
                Have a code?
              </ButtonLink>
            </div>
          </div>
        </main>
      </div>
      <HowItWorks />
      <EveryDay />
      <footer className={styles.footer}>
        <Link href="/privacy">Privacy</Link>
        <Link href="/report">Report a problem</Link>
      </footer>
    </div>
  );
}
