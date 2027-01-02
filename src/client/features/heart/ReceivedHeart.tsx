import { useLocation } from "wouter";
import { formatDeadline } from "../../app/deadline.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { acceptHeart, endHeart } from "../../heart/index.ts";
import { type Access, isTurnedAway } from "../../sealed/index.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { ReportLink } from "../booth/live/ReportLink.tsx";
import { HeartTicket } from "./HeartTicket.tsx";

interface ReceivedHeartProps {
  readonly access: Access;
  readonly expiresAt: number;
  /** Accepted, or too late: either way it is worth looking again. */
  readonly onAccepted: () => void;
}

/** A plain ticket until someone accepts. Their photo is not even fetched before that. */
export function ReceivedHeart({ access, expiresAt, onAccepted }: ReceivedHeartProps) {
  const [, navigate] = useLocation();
  const { busy, problem, submit } = useSubmission();

  const accept = () =>
    void submit(async () => {
      try {
        await acceptHeart(access, expiresAt);
      } catch (error) {
        if (!isTurnedAway(error)) throw error;
      }
      onAccepted();
    });
  const decline = () =>
    void submit(async () => {
      await endHeart(access);
      navigate("/");
    });

  return (
    <Screen
      title="Someone saved you half a heart"
      back="/"
      figure={<HeartTicket />}
      actions={
        <>
          <Button busy={busy} onClick={accept}>
            See their half
          </Button>
          <Button variant="secondary" disabled={busy} onClick={decline}>
            No thanks
          </Button>
        </>
      }
    >
      <p>
        They’ve taken their side of one photo. You take yours, and the two are joined on your phone.
        You have until {formatDeadline(expiresAt)}.
      </p>
      <p>
        Accepting makes this yours to finish, and the link stops working for anyone else. Saying no
        deletes their photo.
      </p>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      <ReportLink inviteKey={`heart:${access.id}`} />
    </Screen>
  );
}
