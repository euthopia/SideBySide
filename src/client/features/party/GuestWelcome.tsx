import { useState } from "react";
import { formatDay } from "../../app/deadline.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { type GuestParty, givenTo, takeBack } from "../../party/index.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { ReportLink } from "../booth/live/ReportLink.tsx";
import { InviteTicket } from "../invite/InviteTicket.tsx";
import styles from "./party.module.css";

interface GuestWelcomeProps {
  readonly party: GuestParty;
  readonly onStart: () => void;
  readonly onDares: () => void;
}

/** What the code on the table opens. */
export function GuestWelcome({ party, onStart, onDares }: GuestWelcomeProps) {
  const { title, organiser, isOpen, erasedAt } = party;
  return (
    <Screen
      title={isOpen ? `Take a strip for ${organiser}` : "Take a strip"}
      back="/"
      figure={
        <InviteTicket card="playful" message={title} stub={`From ${organiser}`} admits="everyone" />
      }
      actions={
        <>
          <Button onClick={onStart}>Open the booth</Button>
          <Button variant="secondary" onClick={onDares}>
            Draw dares
          </Button>
        </>
      }
    >
      {isOpen ? (
        <>
          <p>
            Take a strip on this phone, on your own or squeezed in together. It’s yours to keep.
            Then, if you like, give {organiser} a copy with a few words.
          </p>
          <p className={styles.soft}>
            Only {organiser} can open what you give. Other guests can’t, unless you say so, and
            neither can we. We delete our copy on {formatDay(erasedAt)}.
          </p>
        </>
      ) : (
        <p>
          No more strips for {organiser} just now. You can still take one and keep it for yourself.
        </p>
      )}
      <p>Not sure how to pose? Draw four dares, and the booth asks for those instead.</p>
      <Given party={party} />
      <ReportLink inviteKey={`party:${party.access.id}`} />
    </Screen>
  );
}

function Given({ party }: { readonly party: GuestParty }) {
  const [given, setGiven] = useState(() => givenTo(party.access.id));
  const { busy, problem, submit } = useSubmission();
  if (given.length === 0) return null;
  const withdraw = (id: string) =>
    void submit(async () => {
      await takeBack(party, id);
      setGiven(givenTo(party.access.id));
    });
  return (
    <section className={styles.given} aria-labelledby="given">
      <h2 id="given">What you gave {party.organiser}</h2>
      <ul>
        {given.map((id, index) => (
          <li key={id}>
            Strip {index + 1}
            <Button
              variant="quiet"
              disabled={busy}
              aria-label={`Take back strip ${index + 1}`}
              onClick={() => withdraw(id)}
            >
              Take it back
            </Button>
          </li>
        ))}
      </ul>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </section>
  );
}
