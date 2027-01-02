import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useObservable } from "../../booth/observable.ts";
import { openTripBook, STOPS_PER_TRIP, type TripBook } from "../../trip/index.ts";
import { LoadingScreen, useBackButton } from "../../ui/index.ts";
import { TripPages } from "./TripPages.tsx";
import { TripPrint } from "./TripPrint.tsx";
import { TripShoot } from "./TripShoot.tsx";

/** One pose, taken again wherever somebody goes. The photos never leave this browser. */
export default function TripScreen() {
  const [book] = useState<TripBook>(openTripBook);
  const trip = useObservable(book);
  const [doing, setDoing] = useState<"pages" | "shooting" | "printing">("pages");
  const [, navigate] = useLocation();
  const backToPages = () => setDoing("pages");
  useBackButton(doing !== "pages", backToPages);
  // biome-ignore lint/correctness/useExhaustiveDependencies: each of the three is a page of its own.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [doing]);

  if (!trip) return <LoadingScreen title="Opening your trip" />;
  const { stops } = trip;

  if (doing === "shooting" && stops.length < STOPS_PER_TRIP) {
    return (
      <TripShoot
        stops={stops}
        onKeep={(photo) => void book.add(photo).then(backToPages)}
        onLeave={backToPages}
      />
    );
  }
  if (doing === "printing" && stops.length > 0) {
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
      onShoot={() => setDoing("shooting")}
      onPrint={() => setDoing("printing")}
      onLeave={() => navigate("/")}
    />
  );
}
