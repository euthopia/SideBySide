import type { FrameId } from "@shared/booth/vocabulary.ts";
import { addDays, type Day } from "@shared/days/calendar.ts";
import { PLANNED_AHEAD_MS } from "@shared/party/protocol.ts";
import { type SubmitEvent, useId, useState } from "react";
import { useLocation } from "wouter";
import { useSubmission } from "../../app/hooks/index.ts";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { startParty } from "../../party/index.ts";
import { Button, InlineNotice, Screen, TextField } from "../../ui/index.ts";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import { FirstNameField } from "../invite/FirstNameField.tsx";
import { PartySign } from "./PartySign.tsx";
import styles from "./party.module.css";
import { LONGEST_TITLE, WEDDING } from "./words.ts";

const DAYS_AHEAD = PLANNED_AHEAD_MS / (24 * 60 * 60 * 1000);

/** Midnight after that day, where this person is. */
const endOf = (day: Day): number => new Date(`${addDays(day, 1)}T00:00`).getTime();

type Kind = "party" | "wedding";

interface KindWords {
  readonly heading: string;
  readonly title: string;
  readonly example: string;
  readonly untitled: string;
  readonly day: string;
  readonly paper: FrameId;
}

const WORDS: Readonly<Record<Kind, KindWords>> = {
  party: {
    heading: "A photobooth for your party",
    title: "Name of the party",
    example: "Mia turns thirty",
    untitled: "Give it a name for the sign.",
    day: "Day of the party",
    paper: "cherry-crush",
  },
  wedding: {
    heading: "A photobooth for your wedding",
    title: "Your names",
    example: "Amelia & Jay",
    untitled: "Guests need to know whose day it is.",
    day: "Day of the wedding",
    paper: "red-thread",
  },
};

/** Once the messages are there, which is after this press. */
const focusFirstProblem = (form: HTMLFormElement): void => {
  requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
};

/** What a party needs to begin, with the sign for the table taking shape beside it. */
export function PlanParty({ today }: { readonly today: Day }) {
  const [, navigate] = useLocation();
  const formId = useId();
  const [kind, setKind] = useState<Kind>(window.location.search === WEDDING ? "wedding" : "party");
  const words = WORDS[kind];
  const [title, setTitle] = useState("");
  const [ownName, setOwnName] = useState("");
  // A couple is who it is for and what it is called.
  const organiser = kind === "wedding" ? title : ownName;
  const [paper, setPaper] = useState<FrameId>(words.paper);
  const [day, setDay] = useState(today);
  const [checked, setChecked] = useState(false);
  const { busy, problem, submit } = useSubmission();
  const last = addDays(today, DAYS_AHEAD);
  const isDayPossible = day >= today && day <= last;

  const start = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setChecked(true);
    const plan = { title: title.trim(), organiser: organiser.trim(), day, paper };
    if (!plan.title || !plan.organiser || !isDayPossible) {
      focusFirstProblem(event.currentTarget);
      return;
    }
    void submit(async () => {
      const { id } = await startParty({ ...plan, endsAt: endOf(day) });
      navigate(`/party/${id}`, { replace: true });
    });
  };

  return (
    <Screen
      title={words.heading}
      bar={<PlacesBar />}
      figure={
        <PartySign
          title={title.trim()}
          organiser={organiser.trim()}
          day={isDayPossible ? day : null}
          link={null}
          isBrief
        />
      }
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
        <ChoiceRow
          legend="What are you planning?"
          options={[
            { value: "party", label: "A party" },
            { value: "wedding", label: "A wedding" },
          ]}
          value={kind}
          onChange={(next) => {
            setKind(next);
            // One they picked themselves stays.
            if (paper === words.paper) setPaper(WORDS[next].paper);
          }}
        />
        <TextField
          label={words.title}
          placeholder={words.example}
          value={title}
          maxLength={LONGEST_TITLE}
          error={checked && !title.trim() ? words.untitled : undefined}
          onChange={(event) => setTitle(event.currentTarget.value)}
        />
        {kind === "party" && (
          <FirstNameField
            value={ownName}
            hint="Guests see it on the sign."
            missing={checked}
            onChange={setOwnName}
          />
        )}
        <TextField
          label={words.day}
          type="date"
          value={day}
          min={today}
          max={last}
          hint="Guests can add strips until two days after."
          error={
            checked && !isDayPossible ? "Choose a day in the next eighteen months." : undefined
          }
          onChange={(event) => setDay(event.currentTarget.value)}
        />
        <div className={styles.papers}>
          <h2>Paper for the strips</h2>
          <p className={styles.soft}>
            Every strip has {title.trim() || words.example} and the day at the bottom. Guests can
            still choose another paper.
          </p>
          <FramePicker value={paper} onChange={setPaper} />
        </div>
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}
