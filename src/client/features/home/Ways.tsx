import { promptText } from "@shared/booth/prompts.ts";
import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { useState } from "react";
import { Link } from "wouter";
import { organisedParties } from "../../party/saved-parties.ts";
import { type ArtId, artPicture } from "../../stickers/index.ts";
import { useIsOn } from "../../switches/index.ts";
import styles from "./Ways.module.css";

/** What else there is besides the live booth, which the first screen already offers. */
export function Ways() {
  const hasDays = useIsOn("days");
  const hasHearts = useIsOn("hearts");
  const canPlan = useIsOn("parties");
  const [hasParty] = useState(() => organisedParties.current().length > 0);
  const pose = promptText(poseOf(dayOn(new Date())));
  return (
    <section className={styles.ways} aria-labelledby="ways-title">
      <h2 id="ways-title">For every kind of day</h2>
      <ul>
        {hasDays && (
          <Way
            to="/days"
            when="A minute a day"
            what={`Half a photo each. Today: ${pose}`}
            art="dream"
          />
        )}
        {hasHearts && (
          <Way
            to="/heart"
            when="Never at once"
            what="Take half a heart. They finish it within a week."
            art="letter"
          />
        )}
        <Way
          to="/solo/four-sides"
          when="Just me"
          what="Four sides of you, then one on a cover."
          art="halo"
        />
        <Way to="/trip" when="On a trip" what="One pose in four places." art="camera" />
        {(canPlan || hasParty) && (
          <Way
            to="/party"
            when="At a party"
            what="One sign on the table. Guests use their own phones and give you copies."
            art="cake"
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
  readonly art: ArtId;
}

function Way({ to, when, what, art }: WayProps) {
  return (
    <li>
      <Link href={to} className={styles.way}>
        <div>
          <h3>{when}</h3>
          <p>{what}</p>
        </div>
        <img className={styles.picture} src={artPicture(art)} alt="" loading="lazy" />
      </Link>
    </li>
  );
}
