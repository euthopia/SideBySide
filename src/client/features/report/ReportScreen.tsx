import { REPORT_REASONS } from "@shared/room/protocol.ts";
import { type SubmitEvent, useId, useState } from "react";
import { useLocation } from "wouter";
import { useHistoryState } from "wouter/use-browser-location";
import { fileReport, type Report } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { Button, ButtonLink, InlineNotice, Screen, TextArea, TextField } from "../../ui/index.ts";
import styles from "./ReportScreen.module.css";

type Reason = Report["reason"];

const REASON_LABELS: Readonly<Record<Reason, string>> = {
  "unwanted-contact": "Someone keeps contacting me",
  "remove-my-photo": "I’m in a photo and want it removed",
  inappropriate: "Something inappropriate happened",
  other: "Something else",
};

export default function ReportScreen() {
  const [, navigate] = useLocation();
  const formId = useId();
  const invite = reportedInvite(useHistoryState());
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState("");
  const [contact, setContact] = useState("");
  const [reasonMissing, setReasonMissing] = useState(false);
  const [sent, setSent] = useState(false);
  const { busy, problem, submit } = useSubmission();

  const goBack = () => (window.history.length > 1 ? window.history.back() : navigate("/"));

  if (sent) return <ReportSent />;

  const sendReport = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReasonMissing(!reason);
    if (!reason) {
      event.currentTarget.querySelector("input")?.focus();
      return;
    }
    submit(async () => {
      await fileReport({ reason, details: details.trim(), contact: contact.trim(), invite });
      setSent(true);
    });
  };

  return (
    <Screen
      title="Report a problem"
      back={goBack}
      actions={
        <Button type="submit" form={formId} busy={busy}>
          Send report
        </Button>
      }
    >
      <p>The other person isn’t told. {invite && "The invitation you came from is included."}</p>
      <form id={formId} className={styles.form} onSubmit={sendReport} noValidate>
        <fieldset className={styles.reasons}>
          <legend>What happened?</legend>
          {REPORT_REASONS.map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="reason"
                checked={reason === option}
                onChange={() => setReason(option)}
              />
              {REASON_LABELS[option]}
            </label>
          ))}
          {reasonMissing && !reason && (
            <p role="alert" className={styles.missing}>
              Choose what happened to continue.
            </p>
          )}
        </fieldset>
        <TextArea
          label="Tell us more (optional)"
          value={details}
          onChange={(event) => setDetails(event.currentTarget.value)}
          maxLength={1000}
        />
        <TextField
          label="Email (optional)"
          hint="Only used to answer this report."
          type="email"
          autoComplete="email"
          value={contact}
          onChange={(event) => setContact(event.currentTarget.value)}
          maxLength={200}
        />
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}

function ReportSent() {
  return (
    <Screen title="Your report is in" actions={<ButtonLink to="/">Go to the start</ButtonLink>}>
      <p>
        A person will read it. If you are in danger right now, contact your local emergency
        services.
      </p>
    </Screen>
  );
}

/** The invitation travels in history state, so it never appears in this page's address. */
function reportedInvite(state: unknown): string {
  const hasInvite = typeof state === "object" && state !== null && "invite" in state;
  return hasInvite && typeof state.invite === "string" ? state.invite : "";
}
