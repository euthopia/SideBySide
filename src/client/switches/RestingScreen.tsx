import { ButtonLink, Screen } from "../ui/index.ts";

/** For someone who still has the address of an extra that is switched off. */
export function RestingScreen({ what }: { readonly what: string }) {
  return (
    <Screen
      title={`${what} is taking a break`}
      back="/"
      actions={<ButtonLink to="/invite">Invite someone</ButtonLink>}
    >
      <p>You can’t start a new one for now. Anything you’ve already started still works.</p>
    </Screen>
  );
}
