import { ButtonLink, Screen } from "../../ui/index.ts";

/** The host opened their own link, usually to see whether it works. */
export function OwnInvitation() {
  return (
    <Screen
      title="This is your own invitation"
      back="/"
      actions={<ButtonLink to="/booth">Go back to your booth</ButtonLink>}
    >
      <p>The link works. Send it to the person you want in the photo, and wait for them inside.</p>
    </Screen>
  );
}
