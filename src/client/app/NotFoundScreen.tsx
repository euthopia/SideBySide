import { ButtonLink, Screen } from "../ui/index.ts";

export default function NotFoundScreen() {
  return (
    <Screen
      title="There’s nothing at this address"
      actions={
        <>
          <ButtonLink to="/">Go to the start</ButtonLink>
          <ButtonLink to="/code" variant="quiet">
            Enter a code instead
          </ButtonLink>
        </>
      }
    >
      <p>If someone sent you here, part of the link may be missing. Ask them to send it again.</p>
    </Screen>
  );
}
