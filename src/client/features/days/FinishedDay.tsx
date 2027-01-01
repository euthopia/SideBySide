import { promptText } from "@shared/booth/prompts.ts";
import type { Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import type { Access } from "../../sealed/index.ts";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import styles from "./days.module.css";
import { useDayPhotos } from "./useDayPhotos.ts";
import { formatDay } from "./words.ts";

interface FinishedDayProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly day: Day;
  readonly onOpen: () => void;
}

/** One finished day as a small print that opens. */
export function FinishedDay({ access, seat, day, onOpen }: FinishedDayProps) {
  const { photos, failed } = useDayPhotos(access, [day], seat);
  const [both] = photos ?? [];
  const label = `${formatDay(day)}: ${promptText(poseOf(day))}`;
  return (
    <button type="button" className={styles.print} onClick={onOpen} aria-label={label}>
      {both ? (
        <RowPhoto row={{ kind: "split", left: both.left, right: both.right }} alt="" />
      ) : (
        <span className={styles.undeveloped}>{failed && "Tap to try again"}</span>
      )}
      <span className={styles.printDate}>{formatDay(day)}</span>
    </button>
  );
}
