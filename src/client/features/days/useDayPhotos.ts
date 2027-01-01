import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { useEffect, useState } from "react";
import { type DayPhotos, readDay } from "../../days/index.ts";
import type { Access } from "../../sealed/index.ts";

/** The photos for some finished days, in the same order. Null until all of them are here. */
export function useDayPhotos(access: Access, days: readonly Day[], seat: DuoSeat) {
  const [photos, setPhotos] = useState<readonly DayPhotos[] | null>(null);
  const [failed, setFailed] = useState(false);
  const wanted = days.join();

  // biome-ignore lint/correctness/useExhaustiveDependencies: access is a new object after each refresh.
  useEffect(() => {
    let closed = false;
    setFailed(false);
    Promise.all(wanted.split(",").map((day) => readDay(access, day, seat))).then(
      (read) => !closed && setPhotos(read),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [access.id, wanted, seat]);

  return { photos, failed };
}
