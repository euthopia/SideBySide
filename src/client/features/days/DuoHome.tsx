import { promptText } from "@shared/booth/prompts.ts";
import { addDays, type Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DayEntry, DuoSeat } from "@shared/days/protocol.ts";
import { useState } from "react";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { type Duo, rememberDuo, savedDuos, stripProgress } from "../../days/index.ts";
import { wardrobe } from "../../mascots/index.ts";
import { Button, Screen } from "../../ui/index.ts";
import { Calendar } from "./Calendar.tsx";
import type { Place } from "./DuoScreen.tsx";
import { DuoSettings } from "./DuoSettings.tsx";
import styles from "./days.module.css";
import { InvitePartner } from "./InvitePartner.tsx";
import { LetThemKnow } from "./LetThemKnow.tsx";
import { NextVisit } from "./NextVisit.tsx";
import { StripProgress } from "./StripProgress.tsx";
import { TodayFrame } from "./TodayFrame.tsx";

interface DuoHomeProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  readonly today: Day;
  readonly onGo: (place: Place) => void;
  readonly onChanged: () => void;
}

/** Whose halves are in, from this person's side. */
export type Progress = "nobody" | "mine" | "theirs" | "both";

function progressOf(days: readonly DayEntry[], day: Day, seat: DuoSeat): Progress {
  const entry = days.find((candidate) => candidate.day === day);
  const mine = entry?.[seat] ?? false;
  const theirs = entry?.[seat === "left" ? "right" : "left"] ?? false;
  if (mine && theirs) return "both";
  if (mine) return "mine";
  return theirs ? "theirs" : "nobody";
}

/** Today first, then the strip it counts towards, then the month behind it. */
export function DuoHome({ duo, seat, today, onGo, onChanged }: DuoHomeProps) {
  const { access, partnerName, days, finished } = duo;
  const name = partnerName ?? "your other half";
  const progress = progressOf(days, today, seat);
  const [openedDay, setOpenedDay] = useState(() => savedDuos.find(access.id)?.openedDay);
  const isSealed = progress === "both" && openedDay !== today;
  const [justOpened, setJustOpened] = useState(false);
  const open = () => {
    rememberDuo(access.id, { openedDay: today });
    setOpenedDay(today);
    setJustOpened(true);
    wardrobe.countPicture(`days ${access.id} ${today}`);
  };
  // Nothing else on the page may give away what is in the envelope.
  if (isSealed) return <SealedDay duo={duo} seat={seat} today={today} onOpen={open} />;

  const yesterday = addDays(today, -1);
  const isYesterdayOpen =
    finished > 0 && ["nobody", "theirs"].includes(progressOf(days, yesterday, seat));
  const strips = stripProgress(finished, days);
  const claimKey = savedDuos.find(access.id)?.claimKey;

  return (
    <Screen
      title={TITLES[progress] ?? promptText(poseOf(today))}
      bar={<PlacesBar />}
      aside={<DuoSettings access={access} partnerName={partnerName} today={today} />}
      figure={
        <TodayFrame
          duo={duo}
          seat={seat}
          today={today}
          progress={progress}
          justOpened={justOpened}
          onOpen={() => onGo({ at: "picture", day: today })}
        />
      }
      actions={
        <TodayActions
          duo={duo}
          progress={progress}
          isYesterdayOpen={isYesterdayOpen}
          onAdd={(when) => onGo({ at: "add", day: when === "today" ? today : yesterday })}
        />
      }
    >
      <p role="status">{statusOf(progress, name, today)}</p>
      {claimKey && <InvitePartner access={{ ...access, key: claimKey }} />}
      <NextVisit duo={duo} onChanged={onChanged} />
      <StripProgress
        access={access}
        seat={seat}
        progress={strips}
        seen={savedDuos.find(access.id)?.stripsSeen ?? 0}
        onOpen={(latest) => onGo({ at: "strip", days: latest })}
      />
      <Calendar
        duo={duo}
        seat={seat}
        today={today}
        onOpen={(day) => onGo({ at: "picture", day })}
        onPrintMonth={(month, printed) => onGo({ at: "month", month, days: printed })}
      />
    </Screen>
  );
}

interface SealedDayProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  readonly today: Day;
  readonly onOpen: () => void;
}

/** Both halves are in and this person hasn't looked yet. That moment gets the page to itself. */
function SealedDay({ duo, seat, today, onOpen }: SealedDayProps) {
  const name = duo.partnerName ?? "Your other half";
  return (
    <Screen
      title={`From ${name}, for today`}
      bar={<PlacesBar />}
      figure={<TodayFrame duo={duo} seat={seat} today={today} progress="theirs" isMineIn />}
      actions={<Button onClick={onOpen}>Open it</Button>}
    >
      <p role="status">You’ve both done today: {promptText(poseOf(today))}</p>
    </Screen>
  );
}

const TITLES: Readonly<Partial<Record<Progress, string>>> = {
  mine: "Yours is in",
  both: "Done for today",
};

function statusOf(progress: Progress, name: string, today: Day): string {
  switch (progress) {
    case "nobody":
      return `Today, for you and ${name}. Take your half whenever you have a minute.`;
    case "theirs":
      return `${name} has taken theirs, and it’s waiting in the envelope. Take yours to open it.`;
    case "mine":
      return `You’ll both see the picture when ${name} adds the other half.`;
    case "both":
      return `Tomorrow: ${promptText(poseOf(addDays(today, 1)))}.`;
  }
}

interface TodayActionsProps {
  readonly duo: Duo;
  readonly progress: Progress;
  readonly isYesterdayOpen: boolean;
  readonly onAdd: (when: "today" | "yesterday") => void;
}

function TodayActions({ duo, progress, isYesterdayOpen, onAdd }: TodayActionsProps) {
  const { access, partnerName } = duo;
  const isMineIn = progress === "mine" || progress === "both";
  return (
    <>
      {!isMineIn && <Button onClick={() => onAdd("today")}>Take my half</Button>}
      {progress === "mine" && partnerName && (
        <LetThemKnow access={access} partnerName={partnerName} />
      )}
      {(progress === "mine" || isYesterdayOpen) && (
        <div className={styles.lesser}>
          {progress === "mine" && (
            <Button variant="quiet" onClick={() => onAdd("today")}>
              Take mine again
            </Button>
          )}
          {isYesterdayOpen && (
            <Button variant="quiet" onClick={() => onAdd("yesterday")}>
              Yesterday is still open
            </Button>
          )}
        </div>
      )}
    </>
  );
}
