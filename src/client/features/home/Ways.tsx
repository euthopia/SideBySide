import { promptText } from "@shared/booth/prompts.ts";
import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { useIsOn } from "../../switches/index.ts";
import { PosePicture } from "../days/PoseCard.tsx";
import { CardArt } from "../invite/CardArt.tsx";
import styles from "./Ways.module.css";

/** The ways to be in one picture, by when the two people are free. */
export function Ways() {
  const hasDays = useIsOn("days");
  const hasHearts = useIsOn("hearts");
  const pose = poseOf(dayOn(new Date()));
  return (
    <section className={styles.ways} aria-labelledby="ways-title">
      <h2 id="ways-title">When are you both free?</h2>
      <ul>
        <Way
          to="/invite"
          when="Right now"
          what="Meet in the booth and take four on one countdown."
          picture={<CardArt card="classic" />}
        />
        {hasDays && (
          <Way
            to="/days"
            when="A minute a day"
            what={`Half a photo each, whenever you can. Today: ${promptText(pose)}`}
            picture={<PosePicture promptId={pose} />}
          />
        )}
        {hasHearts && (
          <Way
            to="/heart"
            when="Never at once"
            what="Take half a heart. They have a week to finish it."
            picture={<CardArt card="romantic" />}
          />
        )}
      </ul>
    </section>
  );
}

interface WayProps {
  readonly to: string;
  readonly when: string;
  readonly what: string;
  readonly picture: ReactNode;
}

function Way({ to, when, what, picture }: WayProps) {
  return (
    <li>
      <Link href={to} className={styles.way}>
        <div className={styles.picture}>{picture}</div>
        <h3>{when}</h3>
        <p>{what}</p>
        <ArrowRight className={styles.go} size={24} strokeWidth={1.5} aria-hidden />
      </Link>
    </li>
  );
}
