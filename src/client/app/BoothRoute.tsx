import { useState } from "react";
import { savedSeat } from "../api/index.ts";
import LiveBooth from "../features/booth/index.ts";
import { ButtonLink, Screen } from "../ui/index.ts";

/** Opens the live booth with the seat this device holds. */
export default function BoothRoute() {
  const [seat] = useState(() => savedSeat.load());

  if (!seat) {
    return (
      <Screen
        title="No booth is open on this device"
        actions={
          <>
            <ButtonLink to="/invite">Invite someone</ButtonLink>
            <ButtonLink to="/code" variant="secondary">
              Enter a code
            </ButtonLink>
          </>
        }
      >
        <p>
          A booth stays on the phone and browser that started or joined it, for 24 hours. If you
          came from an invitation, open that link again.
        </p>
      </Screen>
    );
  }

  return (
    <LiveBooth credentials={seat} invite={seat.invite ?? null} hostName={seat.hostName ?? null} />
  );
}
