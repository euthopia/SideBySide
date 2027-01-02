import { findCity } from "@shared/booth/cities.ts";
import { addDays, dayOn } from "@shared/days/calendar.ts";
import { CalendarPlus } from "lucide-react";
import { type CSSProperties, type SubmitEvent, useId, useState } from "react";
import { useSubmission } from "../../app/hooks/index.ts";
import { type Duo, daysUntil, planVisit, type Visit } from "../../days/index.ts";
import { Mascot } from "../../mascots/index.ts";
import { Button, Dialog, InlineNotice, TextField } from "../../ui/index.ts";
import { CityField } from "../booth/stages/CityField.tsx";
import styles from "./NextVisit.module.css";
import { formatDay } from "./words.ts";

/** They stand this many days apart at most, so the walk is visible from the first evening. */
const FARTHEST_DAYS = 60;

interface NextVisitProps {
  readonly duo: Duo;
  /** Looks the pair up again, so the new date shows. */
  readonly onChanged: () => void;
}

/** How long until they are in one place. Pip and Fig walk towards each other as the days go by. */
export function NextVisit({ duo: { access, visit }, onChanged }: NextVisitProps) {
  const [planning, setPlanning] = useState(false);
  const days = visit && daysUntil(visit, new Date());
  const isAhead = visit !== null && days !== null && days >= 0;

  return (
    <section className={styles.visit} aria-labelledby="visit-title">
      {isAhead ? (
        <>
          <h2 id="visit-title" className={styles.count}>
            {days === 0 ? (
              "Today"
            ) : (
              <>
                <strong>{days}</strong> {days === 1 ? "sleep" : "sleeps"}
              </>
            )}
          </h2>
          <div
            className={styles.road}
            style={{ "--apart": Math.min(days / FARTHEST_DAYS, 1) } as CSSProperties}
            aria-hidden
          >
            <Mascot who="pip" />
            <Mascot who="fig" />
          </div>
          <p>{meetingText(visit, days)}</p>
          <Button variant="quiet" onClick={() => setPlanning(true)}>
            Change the date
          </Button>
        </>
      ) : (
        <div className={styles.empty}>
          <div>
            <h2 id="visit-title">{visit ? "And the next one?" : "When do you meet next?"}</h2>
            <p>Count the sleeps together. Only the two of you can read it.</p>
          </div>
          <Button
            variant="secondary"
            icon={<CalendarPlus size={20} strokeWidth={1.5} aria-hidden />}
            onClick={() => setPlanning(true)}
          >
            Add a date
          </Button>
        </div>
      )}
      <Dialog open={planning} title="Your next visit" onClose={() => setPlanning(false)}>
        {planning && (
          <PlanVisit
            visit={isAhead ? visit : null}
            onSave={async (next) => {
              await planVisit(access, next);
              setPlanning(false);
              onChanged();
            }}
          />
        )}
      </Dialog>
    </section>
  );
}

function meetingText(visit: Visit, days: number): string {
  const city = visit.city && findCity(visit.city)?.name;
  if (days === 0) return city ? `You meet in ${city}.` : "You’re together.";
  return city ? `Until ${city}, ${formatDay(visit.day)}` : `Until ${formatDay(visit.day)}`;
}

interface PlanVisitProps {
  readonly visit: Visit | null;
  readonly onSave: (visit: Visit | null) => Promise<void>;
}

function PlanVisit({ visit, onSave }: PlanVisitProps) {
  const formId = useId();
  const [city, setCity] = useState(visit?.city ?? null);
  const today = dayOn(new Date());
  const { busy, problem, submit } = useSubmission();
  const save = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const day = new FormData(event.currentTarget).get("day");
    if (typeof day === "string" && day) submit(() => onSave({ day, city }));
  };
  return (
    <form id={formId} className={styles.plan} onSubmit={save}>
      <TextField
        type="date"
        name="day"
        label="The day you meet"
        required
        min={addDays(today, -1)}
        defaultValue={visit?.day}
      />
      <CityField
        label="Where"
        hint="Optional. The days are counted by this city’s calendar."
        value={city}
        onChange={setCity}
      />
      <p>Your other half sees it too, and can change it.</p>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      <Button type="submit" busy={busy}>
        Save the date
      </Button>
      {visit && (
        <Button variant="quiet" disabled={busy} onClick={() => submit(() => onSave(null))}>
          Clear it
        </Button>
      )}
    </form>
  );
}
