import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { ButtonLink } from "../../ui/index.ts";
import { PoseCard } from "../days/PoseCard.tsx";
import styles from "./EveryDay.module.css";

/** The daily photo, for people who have finished a strip and wonder what comes next. */
export function EveryDay() {
  return (
    <section className={styles.everyDay} aria-labelledby="every-day-title">
      <PoseCard promptId={poseOf(dayOn(new Date()))} />
      <div className={styles.words}>
        <h2 id="every-day-title">Day by Day</h2>
        <p>
          One pose a day, the same for everyone. You each take half when you have a minute, and see
          the whole picture once both are in. Every four days print a strip.
        </p>
        <ButtonLink to="/days" variant="secondary">
          Do it with someone
        </ButtonLink>
      </div>
    </section>
  );
}
