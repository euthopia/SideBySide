import { type SubmitEvent, useId, useState } from "react";
import { useLocation } from "wouter";
import { lookupInvite } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { Button, InlineNotice, Screen, TextField } from "../../ui/index.ts";
import { InviteTicket } from "../invite/InviteTicket.tsx";
import styles from "./CodeScreen.module.css";
import { readInvitation } from "./read-invitation.ts";
import { TicketFigure } from "./TicketFigure.tsx";

const PROBLEMS = {
  unreadable: "A code is a word and four numbers, like MINT 4207.",
  unavailable: "No open booth has this code. Check it with your host, or ask for a new one.",
  full: "That booth already has two people in it.",
} as const;

export default function CodeScreen() {
  const [, navigate] = useLocation();
  const formId = useId();
  const [typed, setTyped] = useState("");
  const [refusal, setRefusal] = useState<keyof typeof PROBLEMS | null>(null);
  const { busy, problem, submit } = useSubmission();

  const findBooth = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invite = readInvitation(typed);
    setRefusal(invite ? null : "unreadable");
    if (!invite) {
      event.currentTarget.querySelector("input")?.focus();
      return;
    }

    submit(async () => {
      const found = await lookupInvite(invite);
      if (found.status === "open") navigate(`/join/${found.inviteKey}`);
      else setRefusal(found.status);
    });
  };

  return (
    <Screen
      title="Enter your code"
      back="/"
      figure={
        <TicketFigure>
          <InviteTicket
            card="classic"
            message={typed.trim().slice(0, 24) || "MINT 4207"}
            stub="Your code"
          />
        </TicketFigure>
      }
      actions={
        <Button type="submit" form={formId} busy={busy}>
          Find the booth
        </Button>
      }
    >
      <form id={formId} onSubmit={findBooth} noValidate>
        <TextField
          className={styles.code}
          label="Code from your host"
          hint="You can paste the whole link here too."
          error={refusal ? PROBLEMS[refusal] : undefined}
          value={typed}
          onChange={(event) => {
            setTyped(event.currentTarget.value);
            setRefusal(null);
          }}
          placeholder="MINT 4207"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="go"
          spellCheck={false}
        />
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}
