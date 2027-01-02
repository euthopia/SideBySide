import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { type SubmitEvent, useId, useState } from "react";
import { Link, Redirect, useLocation } from "wouter";
import { track } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { savedDuos, startDuo } from "../../days/index.ts";
import { RestingScreen, useIsOn } from "../../switches/index.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { FirstNameField } from "../invite/FirstNameField.tsx";
import styles from "./days.module.css";
import { PoseCard } from "./PoseCard.tsx";

/** Everyone this device does Day by Day with, or how to start. */
export default function DaysScreen() {
  const [duos] = useState(() => savedDuos.all());
  const [adding, setAdding] = useState(duos.length === 0);
  const [only] = duos;
  const canStart = useIsOn("days");

  if (!adding && duos.length === 1 && only) return <Redirect to={`/days/${only.id}`} replace />;
  if (adding) return canStart ? <StartDays /> : <RestingScreen what="Day by Day" />;
  return (
    <Screen
      title="Day by Day"
      bar={<PlacesBar />}
      figure={<PoseCard promptId={poseOf(dayOn(new Date()))} />}
      actions={
        <Button variant="secondary" onClick={() => setAdding(true)}>
          Start with someone else
        </Button>
      }
    >
      <ul className={styles.people}>
        {duos.map(({ id, partnerName }) => (
          <li key={id}>
            <Link href={`/days/${id}`}>{partnerName ?? "Waiting for someone to join"}</Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function StartDays() {
  const [, navigate] = useLocation();
  const formId = useId();
  const [name, setName] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  const { busy, problem, submit } = useSubmission();

  const start = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ownName = name.trim();
    setNameMissing(!ownName);
    if (!ownName) {
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    void submit(async () => {
      const { id } = await startDuo(ownName);
      track({ name: "days_started", mode: "none" });
      navigate(`/days/${id}`, { replace: true });
    });
  };

  return (
    <Screen
      title="One photo a day, half each"
      bar={<PlacesBar />}
      figure={<PoseCard promptId={poseOf(dayOn(new Date()))} />}
      actions={
        <Button type="submit" form={formId} busy={busy}>
          Start Day by Day
        </Button>
      }
    >
      <p>
        There’s one pose a day. You each take your half whenever you have a minute, and see the
        whole picture once both are in. Every four days together print a strip.
      </p>
      <form id={formId} onSubmit={start} noValidate>
        <FirstNameField
          value={name}
          hint="Only the person you invite can read it."
          missing={nameMissing}
          onChange={setName}
        />
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}
