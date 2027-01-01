import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import type { Access } from "../../sealed/index.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { PictureKeepsake } from "../booth/halves/PictureKeepsake.tsx";
import { useDayPhotos } from "./useDayPhotos.ts";
import { formatDay, formatPrintDays } from "./words.ts";

interface DayPictureProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly day: Day;
  readonly onLeave: () => void;
}

/** One finished day, to look at, save or share. */
export function DayPicture({ access, seat, day, onLeave }: DayPictureProps) {
  const { photos, failed } = useDayPhotos(access, [day], seat);
  const [both] = photos ?? [];
  if (!both) {
    return (
      <Screen title={failed ? "This day didn’t open" : "Opening"} back={onLeave}>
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
  return (
    <PictureKeepsake
      {...both}
      title={formatDay(day)}
      alt={`The two of you on ${formatDay(day)}`}
      date={formatPrintDays([day])}
      fileName={`day-by-day-${day}`}
      note="We keep this for 40 days from the day you took it. Save the ones you want for longer."
      onLeave={onLeave}
    />
  );
}
