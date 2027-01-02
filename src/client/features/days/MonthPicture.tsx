import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { useCallback, useState } from "react";
import type { DayPhotos, Month } from "../../days/index.ts";
import type { Access } from "../../sealed/index.ts";
import { createStripRenderer } from "../../strip/index.ts";
import { CardKeepsake } from "../booth/halves/CardKeepsake.tsx";
import { OpenedDays } from "./OpenedDays.tsx";
import { formatMonth } from "./words.ts";

interface MonthPictureProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly month: Month;
  /** The finished days in it. */
  readonly days: readonly Day[];
  readonly onLeave: () => void;
}

/** A whole month of the two of them on one sheet. */
export function MonthPicture({ access, seat, month, days, onLeave }: MonthPictureProps) {
  return (
    <OpenedDays access={access} seat={seat} days={days} onLeave={onLeave}>
      {(photos) => <Sheet month={month} photos={photos} onLeave={onLeave} />}
    </OpenedDays>
  );
}

interface SheetProps {
  readonly month: Month;
  readonly photos: readonly DayPhotos[];
  readonly onLeave: () => void;
}

function Sheet({ month, photos, onLeave }: SheetProps) {
  const [renderer] = useState(() => createStripRenderer());
  const title = `${formatMonth(month)}, together`;
  const draw = useCallback(
    () =>
      renderer.month({
        title,
        rows: photos.map(({ left, right }) => ({ kind: "split", left, right })),
      }),
    [renderer, title, photos],
  );
  return (
    <CardKeepsake
      draw={draw}
      partnerAgrees={photos.every(({ partnerAgrees }) => partnerAgrees)}
      title={title}
      alt={`${photos.length} days of the two of you in ${formatMonth(month)}`}
      fileName={`day-by-day-${month}`}
      note="Each day disappears from here 40 days after you took it. This sheet is yours to keep."
      onLeave={onLeave}
    />
  );
}
