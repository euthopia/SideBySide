import type { ReactNode } from "react";
import type { LiveEnding } from "../../../booth/contracts.ts";
import { Button, ButtonLink, Screen } from "../../../ui/index.ts";

interface EndingProps {
  readonly because: LiveEnding;
  /** Null when this person never got as far as meeting them. */
  readonly partnerName: string | null;
  readonly onReopen: () => void;
}

interface Explanation {
  readonly title: string;
  readonly text: string;
  readonly next: ReactNode;
}

/** Why the booth is over, and one useful thing to do about it. */
export function Ending({ because, partnerName, onReopen }: EndingProps) {
  const { title, text, next } = explain(because, partnerName ?? "The other person", onReopen);
  return (
    <Screen
      title={title}
      actions={
        <>
          {next}
          <ButtonLink to="/" variant="quiet">
            Go to the start
          </ButtonLink>
        </>
      }
    >
      <p>{text}</p>
    </Screen>
  );
}

function explain(because: LiveEnding, partnerName: string, onReopen: () => void): Explanation {
  const inviteSomeone = <ButtonLink to="/invite">Invite someone</ButtonLink>;

  switch (because) {
    case "left":
      return {
        title: "You’ve left the booth",
        text: "It’s closed for both of you. Photos that weren’t saved are gone.",
        next: inviteSomeone,
      };
    case "partner-left":
      return {
        title: `${partnerName} has left`,
        text: "The booth closes when either person leaves. You can start a new one together any time.",
        next: inviteSomeone,
      };
    case "turned-away":
      return {
        title: "Not this time",
        text: "Your host didn’t let you in. If that seems like a mistake, message them and open the invitation again.",
        next: <ButtonLink to="/solo">Use one phone</ButtonLink>,
      };
    case "expired":
      return {
        title: "This booth has closed",
        text: "Booths stay open for 24 hours. The photos in this one have been deleted.",
        next: inviteSomeone,
      };
    case "unauthorized":
      return {
        title: "We can’t find your place",
        text: "This device no longer has a seat in the booth. If you were invited, open the invitation again and ask to come in.",
        next: <ButtonLink to="/code">Enter a code</ButtonLink>,
      };
    case "replaced":
      return {
        title: "The booth is open somewhere else",
        text: "You opened it on another device, or in another tab. Carry on there, or bring it back here.",
        next: <Button onClick={onReopen}>Use it here instead</Button>,
      };
  }
}
