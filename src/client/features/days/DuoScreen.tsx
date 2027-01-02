import { type Day, dayOn } from "@shared/days/calendar.ts";
import { useCallback, useEffect, useState } from "react";
import { failureMessage } from "../../app/hooks/index.ts";
import { type Duo, findDuo, type Month } from "../../days/index.ts";
import { Button, ButtonLink, InlineNotice, LoadingScreen, Screen } from "../../ui/index.ts";
import { BlankTicket } from "../invite/InviteTicket.tsx";
import { AddHalf } from "./AddHalf.tsx";
import { DayPicture } from "./DayPicture.tsx";
import { DuoHome } from "./DuoHome.tsx";
import { DuoStrip } from "./DuoStrip.tsx";
import { JoinDays } from "./JoinDays.tsx";
import { MonthPicture } from "./MonthPicture.tsx";

/** How often to look for the other half while someone is watching for it. */
const LOOK_AGAIN_MS = 30_000;

type Loaded =
  | { readonly kind: "loading" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "gone" }
  | { readonly kind: "found"; readonly duo: Duo };

export type Place =
  | { readonly at: "home" }
  | { readonly at: "add"; readonly day: Day }
  | { readonly at: "picture"; readonly day: Day }
  | { readonly at: "month"; readonly month: Month; readonly days: readonly Day[] }
  | { readonly at: "strip"; readonly days: readonly Day[] };

const HOME: Place = { at: "home" };

/** One pair's days: whatever they are looking at, on one address. */
export default function DuoScreen({ duoId }: { readonly duoId: string }) {
  const { loaded, refresh } = useDuo(duoId);
  const [place, setPlace] = useState<Place>(HOME);
  const goHome = useCallback(() => setPlace(HOME), []);

  if (loaded.kind === "loading") return <LoadingScreen title="Opening" />;
  if (loaded.kind === "failed") {
    return (
      <Screen
        title="We couldn’t open this"
        back="/"
        actions={<Button onClick={refresh}>Try again</Button>}
      >
        <InlineNotice tone="problem">{loaded.message}</InlineNotice>
      </Screen>
    );
  }
  if (loaded.kind === "gone") {
    return (
      <Screen
        title="This link doesn’t open anything"
        back="/"
        figure={<BlankTicket />}
        actions={<ButtonLink to="/days">Start Day by Day</ButtonLink>}
      >
        <p>
          Someone else may have joined with it, one of you may have ended it, or part of the link
          may be missing. If you’ve joined before, open it in the browser you used then.
        </p>
      </Screen>
    );
  }

  const { duo } = loaded;
  const { access, role } = duo;
  if (role === "invited") return <JoinDays duo={duo} onJoined={refresh} />;
  switch (place.at) {
    case "home":
      return (
        <DuoHome
          duo={duo}
          seat={role}
          today={dayOn(new Date())}
          onGo={setPlace}
          onChanged={refresh}
        />
      );
    case "add":
      return (
        <AddHalf
          duo={duo}
          seat={role}
          day={place.day}
          onAdded={() => {
            refresh();
            goHome();
          }}
          onLeave={goHome}
        />
      );
    case "picture":
      return <DayPicture access={access} seat={role} day={place.day} onLeave={goHome} />;
    case "month":
      return (
        <MonthPicture
          access={access}
          seat={role}
          month={place.month}
          days={place.days}
          onLeave={goHome}
        />
      );
    case "strip":
      return <DuoStrip duo={duo} seat={role} days={place.days} onLeave={goHome} />;
  }
}

/** Loads the pair, and looks again on return to the page and every so often while it is open. */
function useDuo(duoId: string) {
  const [loaded, setLoaded] = useState<Loaded>({ kind: "loading" });

  const refresh = useCallback(() => {
    findDuo(duoId, window.location.hash).then(
      (duo) => setLoaded(duo ? { kind: "found", duo } : { kind: "gone" }),
      (error: unknown) =>
        // What is already on screen is better than an error about a background check.
        setLoaded((current) =>
          current.kind === "found" ? current : { kind: "failed", message: failureMessage(error) },
        ),
    );
  }, [duoId]);

  useEffect(() => {
    refresh();
    const lookIfVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = setInterval(lookIfVisible, LOOK_AGAIN_MS);
    document.addEventListener("visibilitychange", lookIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", lookIfVisible);
    };
  }, [refresh]);

  return { loaded, refresh };
}
