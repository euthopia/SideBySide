import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { DAYS_PER_STRIP, type StripProgress as Progress } from "../../days/index.ts";
import type { Access } from "../../sealed/index.ts";
import { Button } from "../../ui/index.ts";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import { NextLook } from "./NextLook.tsx";
import styles from "./StripProgress.module.css";
import { useDayPhotos } from "./useDayPhotos.ts";

interface StripProgressProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly progress: Progress;
  /** Strips this person has already watched print. */
  readonly seen: number;
  readonly onOpen: (days: readonly Day[]) => void;
}

/** The next strip, filling with their own days. Missing one costs nothing. */
export function StripProgress({ access, seat, progress, seen, onOpen }: StripProgressProps) {
  const { strips, towardsNext, latest, current } = progress;
  const isNew = latest !== null && strips > seen;
  const filled = isNew && latest ? latest : current;
  return (
    <section className={styles.progress} aria-label="Your next strip">
      <ol className={styles.film} aria-hidden="true">
        {Array.from({ length: DAYS_PER_STRIP }, (_, index) => {
          const day = filled[index];
          return (
            <li key={day ?? `empty ${index}`}>
              {day && <Frame access={access} seat={seat} day={day} />}
            </li>
          );
        })}
      </ol>
      {isNew && latest ? (
        <>
          <p>That’s four days together. Your strip is ready.</p>
          <Button onClick={() => onOpen(latest)}>Print it</Button>
        </>
      ) : (
        <>
          <h2>{strips === 0 ? "Your first strip together" : "Your next strip together"}</h2>
          <p>
            <strong>
              {towardsNext} of {DAYS_PER_STRIP}
            </strong>{" "}
            memories collected. Take a photo whenever you both have time.
          </p>
          {latest && (
            <Button variant="quiet" onClick={() => onOpen(latest)}>
              See your last strip
            </Button>
          )}
        </>
      )}
      <NextLook />
    </section>
  );
}

function Frame({ access, seat, day }: Pick<StripProgressProps, "access" | "seat"> & { day: Day }) {
  const { photos } = useDayPhotos(access, [day], seat);
  const [both] = photos ?? [];
  return both && <RowPhoto row={{ kind: "split", left: both.left, right: both.right }} alt="" />;
}
