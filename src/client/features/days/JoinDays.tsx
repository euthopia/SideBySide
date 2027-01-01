import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { type SubmitEvent, useId, useState } from "react";
import { useLocation } from "wouter";
import { track } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { type Duo, endDuo, joinDuo } from "../../days/index.ts";
import { isTurnedAway } from "../../sealed/index.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { ReportLink } from "../booth/live/ReportLink.tsx";
import { FirstNameField } from "../invite/FirstNameField.tsx";
import { PoseCard } from "./PoseCard.tsx";

interface JoinDaysProps {
  readonly duo: Duo;
  /** Joined, or too late: either way it is worth looking again. */
  readonly onJoined: () => void;
}

export function JoinDays({ duo, onJoined }: JoinDaysProps) {
  const { access, partnerName } = duo;
  const [, navigate] = useLocation();
  const formId = useId();
  const [name, setName] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  const { busy, problem, submit } = useSubmission();

  const join = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ownName = name.trim();
    setNameMissing(!ownName);
    if (!ownName) {
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    void submit(async () => {
      try {
        await joinDuo(access, ownName);
        track({ name: "days_joined", mode: "none" });
      } catch (error) {
        if (!isTurnedAway(error)) throw error;
      }
      onJoined();
    });
  };
  const decline = () =>
    void submit(async () => {
      await endDuo(access);
      navigate("/");
    });

  return (
    <Screen
      title={`${partnerName} wants to take a photo a day with you`}
      back="/"
      figure={<PoseCard promptId={poseOf(dayOn(new Date()))} />}
      actions={
        <>
          <Button type="submit" form={formId} busy={busy}>
            Join {partnerName}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={decline}>
            No thanks
          </Button>
        </>
      }
    >
      <p>
        You each take half of the day’s pose, whenever suits you. Neither of you sees the other’s
        half until both are in. Only you two can open the photos.
      </p>
      <form id={formId} onSubmit={join} noValidate>
        <FirstNameField
          value={name}
          hint={`Only ${partnerName} can read it.`}
          missing={nameMissing}
          onChange={setName}
        />
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      <ReportLink inviteKey={`days:${access.id}`} />
    </Screen>
  );
}
