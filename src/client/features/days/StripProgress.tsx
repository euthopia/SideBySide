import type { Day } from "@shared/days/calendar.ts";
import { HeartMark } from "../../art/index.ts";
import { DAYS_PER_STRIP, type StripProgress as Progress } from "../../days/index.ts";
import { Button } from "../../ui/index.ts";
import styles from "./days.module.css";

interface StripProgressProps {
  readonly progress: Progress;
  /** Strips this person has already watched print. */
  readonly seen: number;
  readonly onOpen: (days: readonly Day[]) => void;
}

/** Four places that fill with finished days. Missing a day costs nothing. */
export function StripProgress({ progress, seen, onOpen }: StripProgressProps) {
  const { strips, towardsNext, latest } = progress;
  const left = DAYS_PER_STRIP - towardsNext;
  const isNew = latest !== null && strips > seen;
  return (
    <section className={styles.progress} aria-label="Your next strip">
      <ol className={styles.places} aria-hidden="true">
        {Array.from({ length: DAYS_PER_STRIP }, (_, index) => `place ${index}`).map(
          (place, index) => (
            <li key={place} data-filled={isNew || index < towardsNext ? "" : undefined}>
              <HeartMark />
            </li>
          ),
        )}
      </ol>
      {isNew && latest ? (
        <>
          <p>That’s four days together. Your strip is ready.</p>
          <Button onClick={() => onOpen(latest)}>Print it</Button>
        </>
      ) : (
        <>
          <p>
            {left === 1 ? "One more day" : `${left} more days`} together and a strip prints. They
            don’t have to be in a row.
          </p>
          {latest && (
            <Button variant="quiet" onClick={() => onOpen(latest)}>
              See your last strip
            </Button>
          )}
        </>
      )}
    </section>
  );
}
