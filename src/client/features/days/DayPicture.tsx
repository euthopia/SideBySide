import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import type { Access } from "../../sealed/index.ts";
import { PictureKeepsake } from "../booth/halves/PictureKeepsake.tsx";
import { OpenedDays } from "./OpenedDays.tsx";
import { formatDay, formatPrintDays } from "./words.ts";

interface DayPictureProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly day: Day;
  readonly onLeave: () => void;
}

/** One finished day, to look at, save or share. */
export function DayPicture({ access, seat, day, onLeave }: DayPictureProps) {
  return (
    <OpenedDays access={access} seat={seat} days={[day]} onLeave={onLeave}>
      {([both]) =>
        both && (
          <PictureKeepsake
            {...both}
            title={formatDay(day)}
            alt={`The two of you on ${formatDay(day)}`}
            date={formatPrintDays([day])}
            fileName={`day-by-day-${day}`}
            note="We keep this for 40 days from the day you took it. Save the ones you want for longer."
            onLeave={onLeave}
          />
        )
      }
    </OpenedDays>
  );
}
