import { useCallback, useState } from "react";
import { useKeptFresh } from "../../app/hooks/index.ts";
import { findParty, type GuestParty } from "../../party/index.ts";
import { Button, ButtonLink, InlineNotice, LoadingScreen, Screen } from "../../ui/index.ts";
import { BlankTicket } from "../invite/InviteTicket.tsx";
import { GuestBooth } from "./GuestBooth.tsx";
import { GuestWelcome } from "./GuestWelcome.tsx";
import { OrganisersSide } from "./OrganisersSide.tsx";

/** One address for everyone. The link somebody holds decides which side of the party they see. */
export default function PartyScreen({ partyId }: { readonly partyId: string }) {
  const { loaded, refresh } = useKeptFresh(
    useCallback(() => findParty(partyId, window.location.hash), [partyId]),
  );
  // Somebody in the booth stays there, whatever happens to the party meanwhile.
  const [inBooth, setInBooth] = useState<GuestParty | null>(null);

  if (inBooth) {
    return (
      <GuestBooth
        party={inBooth}
        onLeave={() => {
          setInBooth(null);
          refresh();
        }}
      />
    );
  }
  switch (loaded.kind) {
    case "loading":
      return <LoadingScreen title="Opening" />;
    case "failed":
      return (
        <Screen
          title="We couldn’t open this"
          back="/"
          actions={<Button onClick={refresh}>Try again</Button>}
        >
          <InlineNotice tone="problem">{loaded.message}</InlineNotice>
        </Screen>
      );
    case "gone":
      return (
        <Screen
          title="This party isn’t here any more"
          back="/"
          figure={<BlankTicket />}
          actions={<ButtonLink to="/solo">Take a strip for yourself</ButtonLink>}
        >
          <p>
            The host may have ended it, or its thirty days may be up. If you copied the link, check
            that all of it came across.
          </p>
        </Screen>
      );
    case "found": {
      const { value: party } = loaded;
      return party.role === "organiser" ? (
        <OrganisersSide party={party} onChanged={refresh} />
      ) : (
        <GuestWelcome party={party} onStart={() => setInBooth(party)} />
      );
    }
  }
}
