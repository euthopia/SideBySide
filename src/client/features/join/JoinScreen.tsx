import { useState } from "react";
import { savedSeat } from "../../api/index.ts";
import { Screen } from "../../ui/index.ts";
import { BlankTicket } from "../invite/InviteTicket.tsx";
import { CameraCheck } from "./CameraCheck.tsx";
import { ClosedInvitation } from "./ClosedInvitation.tsx";
import { DeclinedInvitation } from "./DeclinedInvitation.tsx";
import { nameInLink } from "./name-in-link.ts";
import { OwnInvitation } from "./OwnInvitation.tsx";
import { ReceivedInvitation } from "./ReceivedInvitation.tsx";
import { TicketFigure } from "./TicketFigure.tsx";
import { useInvitation } from "./useInvitation.ts";

/** Everything between opening a link and asking to come in. */
export default function JoinScreen({ inviteKey }: { readonly inviteKey: string }) {
  const { invitation, close, retry } = useInvitation(inviteKey);
  const [step, setStep] = useState<"reading" | "camera" | "declined">("reading");
  const [name, setName] = useState(() => nameInLink(window.location.hash));
  const [isOwn] = useState(() => savedSeat.load()?.invite?.inviteKey === inviteKey);

  if (isOwn) return <OwnInvitation />;
  if (invitation.status === "looking") {
    return (
      <Screen
        title="Opening your invitation"
        figure={
          <TicketFigure>
            <BlankTicket />
          </TicketFigure>
        }
      />
    );
  }
  if (invitation.status !== "open") {
    return <ClosedInvitation invitation={invitation} onRetry={retry} />;
  }
  if (step === "declined") {
    return (
      <DeclinedInvitation hostName={invitation.hostName} onReturn={() => setStep("reading")} />
    );
  }
  if (step === "camera") {
    return (
      <CameraCheck
        invitation={invitation}
        name={name}
        onBack={() => setStep("reading")}
        onClosed={close}
      />
    );
  }
  return (
    <ReceivedInvitation
      invitation={invitation}
      name={name}
      onNameChange={setName}
      onAccept={() => setStep("camera")}
      onDecline={() => setStep("declined")}
    />
  );
}
