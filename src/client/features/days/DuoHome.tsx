import { promptText } from "@shared/booth/prompts.ts";
import { addDays, type Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DayEntry, DuoSeat } from "@shared/days/protocol.ts";
import { type Duo, savedDuos, stripProgress } from "../../days/index.ts";
import { Button, Screen } from "../../ui/index.ts";
import { Album } from "./Album.tsx";
import type { Place } from "./DuoScreen.tsx";
import { DuoSettings } from "./DuoSettings.tsx";
import styles from "./days.module.css";
import { InvitePartner } from "./InvitePartner.tsx";
import { LetThemKnow } from "./LetThemKnow.tsx";
import { StripProgress } from "./StripProgress.tsx";
import { TodayFrame } from "./TodayFrame.tsx";

interface DuoHomeProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  readonly today: Day;
  readonly onGo: (place: Place) => void;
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

/** Today first, then the strip it counts towards, then the days behind it. */
export function DuoHome({ duo, seat, today, onGo }: DuoHomeProps) {
  const { access, partnerName, days, finished } = duo;
  const name = partnerName ?? "your other half";
  const progress = progressOf(days, today, seat);
  const yesterday = addDays(today, -1);
  const missedYesterday =
    finished > 0 && ["nobody", "theirs"].includes(progressOf(days, yesterday, seat));
  const strips = stripProgress(finished, days);
  const claimKey = savedDuos.find(access.id)?.claimKey;

  return (
    <Screen
      title={TITLES[progress] ?? promptText(poseOf(today))}
      back="/"
      figure={
        <TodayFrame
          duo={duo}
          seat={seat}
          today={today}
          progress={progress}
          onOpen={() => onGo({ at: "picture", day: today })}
        />
      }
    >
      <div className={styles.today}>
        <p role="status">{statusOf(progress, name, today)}</p>
        {progress === "nobody" || progress === "theirs" ? (
          <Button onClick={() => onGo({ at: "add", day: today })}>Take my half</Button>
        ) : (
          progress === "mine" && (
            <>
              {partnerName && <LetThemKnow access={access} partnerName={partnerName} />}
              <Button variant="quiet" onClick={() => onGo({ at: "add", day: today })}>
                Take mine again
              </Button>
            </>
          )
        )}
        {missedYesterday && (
          <Button variant="quiet" onClick={() => onGo({ at: "add", day: yesterday })}>
            Yesterday is still open
          </Button>
        )}
      </div>
      {claimKey && <InvitePartner access={{ ...access, key: claimKey }} />}
      <StripProgress
        progress={strips}
        seen={savedDuos.find(access.id)?.stripsSeen ?? 0}
        onOpen={(latest) => onGo({ at: "strip", days: latest })}
      />
      <Album duo={duo} seat={seat} except={today} onOpen={(day) => onGo({ at: "picture", day })} />
      <DuoSettings access={access} partnerName={partnerName} today={today} />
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
      return `Today’s pose for you and ${name}. Take your half whenever you have a minute.`;
    case "theirs":
      return `${name} has done theirs. Add yours to see it.`;
    case "mine":
      return `You’ll both see the picture when ${name} adds the other half.`;
    case "both":
      return `Tomorrow: ${promptText(poseOf(addDays(today, 1)))}.`;
  }
}
