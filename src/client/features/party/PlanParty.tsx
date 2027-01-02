import { addDays, type Day } from "@shared/days/calendar.ts";
import { PLANNED_AHEAD_MS } from "@shared/party/protocol.ts";
import { type SubmitEvent, useId, useState } from "react";
import { useLocation } from "wouter";
import { useSubmission } from "../../app/hooks/index.ts";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { startParty } from "../../party/index.ts";
import { Button, InlineNotice, Screen, TextField } from "../../ui/index.ts";
import { FirstNameField } from "../invite/FirstNameField.tsx";
import { PartySign } from "./PartySign.tsx";
import styles from "./party.module.css";
import { LONGEST_TITLE } from "./words.ts";

const DAYS_AHEAD = PLANNED_AHEAD_MS / (24 * 60 * 60 * 1000);

/** Midnight after that day, where this person is. */
const endOf = (day: Day): number => new Date(`${addDays(day, 1)}T00:00`).getTime();

/** What a party needs to begin, with the sign for the table taking shape beside it. */
export function PlanParty({ today }: { readonly today: Day }) {
  const [, navigate] = useLocation();
  const formId = useId();
  const [title, setTitle] = useState("");
  const [organiser, setOrganiser] = useState("");
  const [day, setDay] = useState(today);
  const [checked, setChecked] = useState(false);
  const { busy, problem, submit } = useSubmission();
  const last = addDays(today, DAYS_AHEAD);
  const isDayPossible = day >= today && day <= last;

  const start = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    const plan = { title: title.trim(), organiser: organiser.trim(), endsAt: endOf(day) };
    const [name, host, date] = event.currentTarget.querySelectorAll("input");
    const missing = !plan.title ? name : !plan.organiser ? host : !isDayPossible ? date : null;
    if (missing) {
      missing.focus();
      return;
    }
    void submit(async () => {
      const { id } = await startParty(plan);
      navigate(`/party/${id}`, { replace: true });
    });
  };

  return (
    <Screen
      title="A photobooth for your party"
      bar={<PlacesBar />}
      figure={<PartySign title={title.trim()} organiser={organiser.trim()} link={null} isBrief />}
      actions={
        <Button type="submit" form={formId} busy={busy}>
          Make the sign
        </Button>
      }
    >
      <p>
        Put one sign on the table. Guests scan it, take a strip on their own phone and keep it. Then
        they can give you a copy with a few words.
      </p>
      <form id={formId} className={styles.section} onSubmit={start} noValidate>
        <TextField
          label="Name of the party"
          placeholder="Mia turns thirty"
          value={title}
          maxLength={LONGEST_TITLE}
          error={checked && !title.trim() ? "Give it a name for the sign." : undefined}
          onChange={(event) => setTitle(event.currentTarget.value)}
        />
        <FirstNameField
          value={organiser}
          hint="Guests see it on the sign."
          missing={checked}
          onChange={setOrganiser}
        />
        <TextField
          label="Day of the party"
          type="date"
          value={day}
          min={today}
          max={last}
          hint="Guests can add strips until two days after."
          error={checked && !isDayPossible ? "Choose a day in the next six months." : undefined}
          onChange={(event) => setDay(event.currentTarget.value)}
        />
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}
