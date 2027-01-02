import { promptText } from "@shared/booth/prompts.ts";
import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { useIsOn } from "../../switches/index.ts";
import { PosePicture } from "../days/PoseCard.tsx";
import { CardArt } from "../invite/CardArt.tsx";
import styles from "./Ways.module.css";

/** The ways to be in one picture, by when the two people are free. Each is one big thing to tap. */
export function Ways() {
  const hasDays = useIsOn("days");
  const hasHearts = useIsOn("hearts");
  const pose = poseOf(dayOn(new Date()));
  return (
    <section className={styles.ways} aria-labelledby="ways-title">
      <h2 id="ways-title">When are you both free?</h2>
      <div className={styles.list}>
        {hasDays && (
          <Way
            to="/days"
            look="days"
            when="A minute a day"
            what="Same pose, half each, whenever you can. Four days together print a strip."
            note={`Today: ${promptText(pose)}`}
            picture={<PosePicture promptId={pose} />}
          />
        )}{" "}
        <Way
          to="/invite"
          look="live"
          when="Right now"
          what="Meet in the booth and take four on one countdown."
          picture={<CardArt card="classic" />}
        />
        {hasHearts && (
          <Way
            to="/heart"
            look="heart"
            when="Never at once"
            what="Take half a heart. They have a week to finish it."
            picture={<CardArt card="romantic" />}
          />
        )}{" "}
      </div>
    </section>
  );
}

interface WayProps {
  readonly to: string;
  readonly look: "days" | "live" | "heart";
  readonly when: string;
  readonly what: string;
  readonly note?: string;
  readonly picture: ReactNode;
}

function Way({ to, look, when, what, note, picture }: WayProps) {
  return (
    <Link href={to} className={styles.way} data-look={look}>
      <div className={styles.picture}>{picture}</div>
      <div className={styles.words}>
        <h3>{when}</h3>
        <p>{what}</p>
        {note && <p className={styles.note}>{note}</p>}
      </div>
    </Link>
  );
}
