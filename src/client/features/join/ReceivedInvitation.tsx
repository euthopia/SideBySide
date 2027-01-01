import { type SubmitEvent, useId, useState } from "react";
import { Link } from "wouter";
import { Button, Screen } from "../../ui/index.ts";
import { FirstNameField } from "../invite/FirstNameField.tsx";
import { InviteTicket } from "../invite/InviteTicket.tsx";
import { PrivacyPromise } from "./PrivacyPromise.tsx";
import styles from "./ReceivedInvitation.module.css";
import { TicketFigure } from "./TicketFigure.tsx";
import type { OpenInvitation } from "./useInvitation.ts";

interface ReceivedInvitationProps {
  readonly invitation: OpenInvitation;
  readonly name: string;
  readonly onNameChange: (name: string) => void;
  readonly onAccept: () => void;
  readonly onDecline: () => void;
}

export function ReceivedInvitation({
  invitation,
  name,
  onNameChange,
  onAccept,
  onDecline,
}: ReceivedInvitationProps) {
  const formId = useId();
  const [nameMissing, setNameMissing] = useState(false);
  const { hostName, card, inviteKey } = invitation;

  const checkCamera = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hasName = name.trim() !== "";
    setNameMissing(!hasName);
    if (hasName) onAccept();
    else event.currentTarget.querySelector("input")?.focus();
  };

  return (
    <Screen
      title={`${hostName} invited you`}
      figure={
        <TicketFigure>
          <InviteTicket card={card} from={hostName} />
        </TicketFigure>
      }
      actions={
        <>
          <Button type="submit" form={formId}>
            Check my camera
          </Button>
          <div className={styles.ways}>
            <Button variant="quiet" onClick={onDecline}>
              Decline
            </Button>
            <Link href="/report" state={{ invite: inviteKey }} className={styles.report}>
              Report
            </Link>
          </div>
        </>
      }
    >
      <p>A live photobooth for two. Four shots, about three minutes.</p>
      <form id={formId} onSubmit={checkCamera} noValidate>
        <FirstNameField
          value={name}
          hint={`${hostName} sees this when you ask to join.`}
          missing={nameMissing}
          onChange={onNameChange}
        />
      </form>
      <PrivacyPromise hostName={hostName} />
    </Screen>
  );
}
