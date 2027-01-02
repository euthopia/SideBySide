import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import type { ReactNode } from "react";
import type { DayPhotos } from "../../days/index.ts";
import type { Access } from "../../sealed/index.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { useDayPhotos } from "./useDayPhotos.ts";

interface OpenedDaysProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly days: readonly Day[];
  readonly onLeave: () => void;
  readonly children: (photos: readonly DayPhotos[]) => ReactNode;
}

/** Fetches and unlocks some finished days, and says so if that doesn't work. */
export function OpenedDays({ access, seat, days, onLeave, children }: OpenedDaysProps) {
  const { photos, failed } = useDayPhotos(access, days, seat);
  if (photos) return children(photos);
  return (
    <Screen title={failed ? "This didn’t open" : "Opening"} back={onLeave}>
      {failed && (
        <InlineNotice tone="problem">
          Check your connection, then go back and open it again.{" "}
          <Button variant="quiet" onClick={onLeave}>
            Go back
          </Button>
        </InlineNotice>
      )}
    </Screen>
  );
}
