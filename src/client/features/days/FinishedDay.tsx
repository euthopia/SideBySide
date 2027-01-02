import { promptText } from "@shared/booth/prompts.ts";
import type { Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import type { Access } from "../../sealed/index.ts";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import styles from "./FinishedDay.module.css";
import { useDayPhotos } from "./useDayPhotos.ts";
import { formatDay } from "./words.ts";

interface FinishedDayProps {
  readonly access: Access;
  readonly seat: DuoSeat;
  readonly day: Day;
  readonly onOpen: () => void;
}

/** One finished day as a tiny photograph that opens. */
export function FinishedDay({ access, seat, day, onOpen }: FinishedDayProps) {
  const { photos } = useDayPhotos(access, [day], seat);
  const [both] = photos ?? [];
  return (
    <button
      type="button"
      className={styles.day}
      onClick={onOpen}
      aria-label={`${formatDay(day)}: ${promptText(poseOf(day))}`}
    >
      {both && <RowPhoto row={{ kind: "split", left: both.left, right: both.right }} alt="" />}
      <span>{Number(day.slice(8))}</span>
    </button>
  );
}
