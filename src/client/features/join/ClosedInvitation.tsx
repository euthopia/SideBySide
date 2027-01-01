import { useState } from "react";
import { savedSeat } from "../../api/index.ts";
import { Button, ButtonLink, Screen } from "../../ui/index.ts";
import { BlankTicket } from "../invite/InviteTicket.tsx";
import { TicketFigure } from "./TicketFigure.tsx";
import type { Invitation } from "./useInvitation.ts";

type Closed = Extract<Invitation, { status: "full" | "busy" | "unavailable" | "failed" }>;

const WORDS = {
  full: {
    title: "This booth is full",
    detail: "A booth holds two people, and both places are taken.",
  },
  busy: {
    title: "Someone else is waiting",
    detail:
      "Another person has asked to join with this link. If they aren’t let in, the place opens up again.",
  },
  unavailable: {
    title: "This invitation isn’t open",
    detail:
      "Invitations last 24 hours, and a host can replace one at any time. Ask for a new link, or check that you have all of this one.",
  },
} as const;

interface ClosedInvitationProps {
  readonly invitation: Closed;
  readonly onRetry: () => void;
}

export function ClosedInvitation({ invitation, onRetry }: ClosedInvitationProps) {
  const { status } = invitation;
  const [hasSeat] = useState(() => savedSeat.load() !== null);
  const { title, detail } =
    status === "failed"
      ? { title: "The invitation didn’t load", detail: invitation.message }
      : WORDS[status];

  return (
    <Screen
      title={title}
      figure={
        <TicketFigure>
          <BlankTicket />
        </TicketFigure>
      }
      actions={
        <>
          {(status === "failed" || status === "busy") && (
            <Button onClick={onRetry}>Try again</Button>
          )}
          {status === "full" && hasSeat && (
            <ButtonLink to="/booth">Go back to your booth</ButtonLink>
          )}
          <ButtonLink to="/invite" variant="secondary">
            Start your own booth
          </ButtonLink>
        </>
      }
    >
      <p>{detail}</p>
    </Screen>
  );
}
