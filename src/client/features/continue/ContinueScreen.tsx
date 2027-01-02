import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { savedSeat, seatFromLink } from "../../api/index.ts";
import { Button, ButtonLink, Screen } from "../../ui/index.ts";
import { BlankTicket } from "../invite/InviteTicket.tsx";

/** Where the code on a computer leads: the same place in the same booth, now on this phone. */
export default function ContinueScreen() {
  const [, navigate] = useLocation();
  const [seat] = useState(() => seatFromLink(window.location.hash));

  // The address holds the key to the seat, so it should not stay in the history of this browser.
  useEffect(() => window.history.replaceState(null, "", window.location.pathname), []);

  if (!seat) {
    return (
      <Screen
        title="This code has run out"
        back="/"
        figure={<BlankTicket />}
        actions={<ButtonLink to="/">Go to the start</ButtonLink>}
      >
        <p>
          Booths stay open for 24 hours. On your computer, ask for a new code and scan that one.
        </p>
      </Screen>
    );
  }

  const carryOn = () => {
    savedSeat.save(seat);
    navigate("/booth", { replace: true });
  };
  return (
    <Screen
      title="Carry on here"
      back="/"
      figure={<BlankTicket />}
      actions={<Button onClick={carryOn}>Open my booth</Button>}
    >
      <p>
        Your booth moves to this phone, with {seat.hostName ? `${seat.hostName}’s` : "your"}{" "}
        invitation. The computer lets go of it by itself.
      </p>
      <p>Only do this with a code from your own screen.</p>
    </Screen>
  );
}
