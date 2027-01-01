import { Link } from "wouter";
import { InviteTicket } from "../invite/InviteTicket.tsx";
import styles from "./HowItWorks.module.css";

const STEPS = [
  {
    title: "Send a ticket",
    detail: "Pick a card, then share the link or read out the short code. There is no account.",
  },
  {
    title: "Meet at the seam",
    detail:
      "You each check your own camera first. You see each other once you let your guest in, side by side and live.",
  },
  {
    title: "Take four, keep one strip",
    detail:
      "Both phones count down together. Retake a shot if you want, choose a frame, and save the strip.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className={styles.how} aria-labelledby="how-it-works-title">
      <div className={styles.words}>
        <h2 id="how-it-works-title">How it works</h2>
        <ol className={styles.steps}>
          {STEPS.map(({ title, detail }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ol>
        <p className={styles.privacy}>
          Private by default. You decide together what gets shared.{" "}
          <Link href="/privacy">How your photos are handled</Link>
        </p>
      </div>
      <div className={styles.ticket}>
        <InviteTicket card="long-distance" from="Mia" />
      </div>
    </section>
  );
}
