import { promptText } from "@shared/booth/prompts.ts";
import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { type ReactNode, useState } from "react";
import { Link } from "wouter";
import { PipAndFig } from "../../mascots/index.ts";
import { organisedParties } from "../../party/saved-parties.ts";
import { artPicture } from "../../stickers/index.ts";
import { useIsOn } from "../../switches/index.ts";
import styles from "./Ways.module.css";

/** The ways to be in one picture, by when the two people are free. */
export function Ways() {
  const hasDays = useIsOn("days");
  const hasHearts = useIsOn("hearts");
  const canPlan = useIsOn("parties");
  const [hasParty] = useState(() => organisedParties.current().length > 0);
  const pose = promptText(poseOf(dayOn(new Date())));
  return (
    <section className={styles.ways} aria-labelledby="ways-title">
      <h2 id="ways-title">Together, or just you</h2>
      <ul>
        <Way
          to="/invite"
          when="Right now"
          what="Meet in the booth and take four photos on one countdown."
          picture={<PipAndFig />}
        />
        {hasDays && (
          <Way
            to="/days"
            when="A minute a day"
            what={`Half a photo each, whenever you can. Today’s pose: ${pose}`}
            picture={<img src={artPicture("dream")} alt="" loading="lazy" />}
          />
        )}
        {hasHearts && (
          <Way
            to="/heart"
            when="Never at once"
            what="Take half a heart. They have a week to finish it."
            picture={<img src={artPicture("letter")} alt="" loading="lazy" />}
          />
        )}
        <Way
          to="/solo/four-sides"
          when="Just me"
          what="Four sides of you: sweet, cool, chaotic and off guard. Then put one on a cover."
          picture={<img src={artPicture("halo")} alt="" loading="lazy" />}
        />
        <Way
          to="/trip"
          when="On a trip"
          what="One pose in four places. You stay still and the world changes behind you."
          picture={<img src={artPicture("camera")} alt="" loading="lazy" />}
        />
        {(canPlan || hasParty) && (
          <Way
            to="/party"
            when="At a party"
            what="One sign on the table. Guests take strips on their own phones, and give you copies."
            picture={<img src={artPicture("cake")} alt="" loading="lazy" />}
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
        <div>
          <h3>{when}</h3>
          <p>{what}</p>
        </div>
        <div className={styles.picture}>{picture}</div>
      </Link>
    </li>
  );
}
