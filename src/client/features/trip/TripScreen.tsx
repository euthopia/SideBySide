import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useObservable } from "../../booth/observable.ts";
import { openTripBook, STOPS_PER_TRIP, type Stop, type TripBook } from "../../trip/index.ts";
import { LoadingScreen, useBackButton } from "../../ui/index.ts";
import { TripPages } from "./TripPages.tsx";
import { TripPrint } from "./TripPrint.tsx";
import { TripShoot } from "./TripShoot.tsx";

type Doing =
  | { readonly at: "pages" | "printing" }
  /** `again` is the stop somebody wants a better photo of. */
  | { readonly at: "shooting"; readonly again?: Stop | undefined };

/** One pose, taken again wherever somebody goes. The photos never leave this browser. */
export default function TripScreen() {
  const [book] = useState<TripBook>(openTripBook);
  const trip = useObservable(book);
  const [doing, setDoing] = useState<Doing>({ at: "pages" });
  const [, navigate] = useLocation();
  const backToPages = () => setDoing({ at: "pages" });
  useBackButton(doing.at !== "pages", backToPages);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of the three is a page of its own.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [doing]);

  if (!trip) return <LoadingScreen title="Opening your trip" />;
  const { stops } = trip;

  if (doing.at === "shooting" && (doing.again || stops.length < STOPS_PER_TRIP)) {
    const { again } = doing;
    return (
      <TripShoot
        stops={stops}
        again={again}
        onKeep={(photo, shape) =>
          void (again ? book.replace(again.id, photo) : book.add(photo, shape)).then(backToPages)
        }
        onLeave={backToPages}
      />
    );
  }
  if (doing.at === "printing" && stops.length > 0) {
    return (
      <TripPrint
        stops={stops}
        onLeave={backToPages}
        onStartAnother={() => void book.clear().then(backToPages)}
      />
    );
  }
  return (
    <TripPages
      trip={trip}
      book={book}
      onShoot={(again) => setDoing({ at: "shooting", again })}
      onPrint={() => setDoing({ at: "printing" })}
      onLeave={() => navigate("/")}
    />
  );
}
