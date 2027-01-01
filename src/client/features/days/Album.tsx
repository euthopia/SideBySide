import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { useState } from "react";
import type { Duo } from "../../days/index.ts";
import { Button } from "../../ui/index.ts";
import styles from "./days.module.css";
import { FinishedDay } from "./FinishedDay.tsx";

const AT_A_TIME = 6;

interface AlbumProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  /** Already on show above. */
  readonly except: Day;
  readonly onOpen: (day: Day) => void;
}

/** The days behind them, newest first. */
export function Album({ duo, seat, except, onOpen }: AlbumProps) {
  const [shown, setShown] = useState(AT_A_TIME);
  const { access, days, finished } = duo;
  const past = days
    .filter(({ day, ordinal }) => ordinal !== null && day !== except)
    .map(({ day }) => day)
    .reverse();
  if (finished === 0) return null;

  return (
    <section className={styles.album} aria-labelledby="album-title">
      <h2 id="album-title">
        <strong>{finished}</strong> {finished === 1 ? "day together" : "days together"}
      </h2>
      {past.length > 0 && (
        <ul>
          {past.slice(0, shown).map((day) => (
            <li key={day}>
              <FinishedDay access={access} seat={seat} day={day} onOpen={() => onOpen(day)} />
            </li>
          ))}
        </ul>
      )}
      {past.length > shown && (
        <Button variant="quiet" onClick={() => setShown(shown + AT_A_TIME)}>
          Show earlier days
        </Button>
      )}
    </section>
  );
}
