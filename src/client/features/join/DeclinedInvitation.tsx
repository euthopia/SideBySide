import { Button, ButtonLink, Screen } from "../../ui/index.ts";

interface DeclinedInvitationProps {
  readonly hostName: string;
  readonly onReturn: () => void;
}

export function DeclinedInvitation({ hostName, onReturn }: DeclinedInvitationProps) {
  return (
    <Screen
      title="Maybe another time"
      actions={
        <>
          <Button variant="secondary" onClick={onReturn}>
            Back to the invitation
          </Button>
          <ButtonLink to="/" variant="quiet">
            Go to the start
          </ButtonLink>
        </>
      }
    >
      <p>
        You didn’t join, and your camera stayed off. We don’t tell {hostName} that you opened this,
        so send a message if you’d like to.
      </p>
    </Screen>
  );
}
