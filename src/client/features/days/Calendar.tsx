import { promptText } from "@shared/booth/prompts.ts";
import type { Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DayEntry, DuoSeat } from "@shared/days/protocol.ts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { type Duo, type Month, monthBefore, monthOf, weeksOf } from "../../days/index.ts";
import { Button, IconButton } from "../../ui/index.ts";
import styles from "./Calendar.module.css";
import { FinishedDay } from "./FinishedDay.tsx";
import { formatMonth, WEEKDAYS } from "./words.ts";

/** A sheet with fewer pictures than this is just a strip. */
const ENOUGH_FOR_A_SHEET = 4;

interface CalendarProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  readonly today: Day;
  readonly onOpen: (day: Day) => void;
  readonly onPrintMonth: (month: Month, days: readonly Day[]) => void;
}

/** The month on the wall, filling with the two of them. A day they missed is only a number. */
export function Calendar({ duo, seat, today, onOpen, onPrintMonth }: CalendarProps) {
  const { access, days, finished } = duo;
  const [month, setMonth] = useState(() => monthOf(today));
  const oldest = monthOf(days[0]?.day ?? today);
  const entries = new Map(days.map((entry) => [entry.day, entry]));
  const finishedDays = days
    .filter(({ day, ordinal }) => ordinal !== null && monthOf(day) === month)
    .map(({ day }) => day);
  const isThisMonth = month === monthOf(today);

  return (
    <section className={styles.calendar} aria-labelledby="calendar-title">
      <header>
        <h2 id="calendar-title">{formatMonth(month)}, together</h2>
        {oldest < monthOf(today) && (
          <div className={styles.turn}>
            <IconButton
              label="The month before"
              icon={<ChevronLeft size={20} strokeWidth={1.5} aria-hidden />}
              disabled={month <= oldest}
              onClick={() => setMonth(monthBefore(month))}
            />
            <IconButton
              label="Back to this month"
              icon={<ChevronRight size={20} strokeWidth={1.5} aria-hidden />}
              disabled={isThisMonth}
              onClick={() => setMonth(monthOf(today))}
            />
          </div>
        )}
      </header>
      {finished > 0 && (
        <p className={styles.total}>
          <strong>{finished}</strong> {finished === 1 ? "day together" : "days together"} so far
        </p>
      )}
      <table>
        <thead>
          <tr>
            {WEEKDAYS.map(({ short, long }) => (
              <th key={long} scope="col" abbr={long}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeksOf(month).map((week, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a week has no other name, and never moves.
            <tr key={index}>
              {week.map((day, weekday) => (
                <td key={day ?? `blank ${weekday}`} data-today={day === today || undefined}>
                  {day && finishedDays.includes(day) ? (
                    <FinishedDay access={access} seat={seat} day={day} onOpen={() => onOpen(day)} />
                  ) : (
                    day && <OpenDay day={day} entry={entries.get(day)} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {finishedDays.length >= ENOUGH_FOR_A_SHEET && (
        <Button variant="secondary" onClick={() => onPrintMonth(month, finishedDays)}>
          Put {formatMonth(month)} on one sheet
        </Button>
      )}
    </section>
  );
}

function OpenDay({ day, entry }: { readonly day: Day; readonly entry: DayEntry | undefined }) {
  const isHalf = Boolean(entry?.left || entry?.right);
  return (
    <span className={styles.open} data-half={isHalf || undefined} title={promptText(poseOf(day))}>
      {Number(day.slice(8))}
      {isHalf && <span className="visually-hidden">, one half is in</span>}
    </span>
  );
}
