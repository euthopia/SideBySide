import { promptText } from "@shared/booth/prompts.ts";
import type { Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { type ReactNode, useEffect, useState } from "react";
import { Envelope } from "../../art/index.ts";
import { type Duo, readHalf } from "../../days/index.ts";
import { type Character, Mascot } from "../../mascots/index.ts";
import type { Access } from "../../sealed/index.ts";
import { StillHalf } from "../booth/halves/StillHalf.tsx";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import { HalfMessage, JoinedView, NameTag } from "../booth/stages/Viewfinder.tsx";
import type { Progress } from "./DuoHome.tsx";
import styles from "./days.module.css";
import { useDayPhotos } from "./useDayPhotos.ts";
import { formatDay } from "./words.ts";

interface TodayFrameProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  readonly today: Day;
  readonly progress: Progress;
  /** True while both are in but the other one is still in its envelope. */
  readonly isMineIn?: boolean;
  /** True right after the envelope was opened, to show it falling away. */
  readonly justOpened?: boolean;
  readonly onOpen?: (() => void) | undefined;
}

/** Today's print, filling up. */
export function TodayFrame({
  duo,
  seat,
  today,
  progress,
  isMineIn = progress === "mine",
  justOpened = false,
  onOpen,
}: TodayFrameProps) {
  if (progress === "both") {
    return (
      <TodaysPicture
        access={duo.access}
        seat={seat}
        today={today}
        justOpened={justOpened}
        onOpen={onOpen}
      />
    );
  }
  const name = duo.partnerName ?? "Them";
  const otherSide = seat === "left" ? "right" : "left";
  const theirs = (
    <>
      {progress === "theirs" ? (
        <Envelope className={`${styles.envelope} ${styles.waiting}`} />
      ) : (
        <Stand who={STANDS_ON[otherSide]}>
          {progress === "mine" ? `Keeping a place for ${name}` : null}
        </Stand>
      )}
      <NameTag side={otherSide}>{name}</NameTag>
    </>
  );
  const mine = isMineIn ? (
    <OwnHalfToday access={duo.access} seat={seat} today={today} />
  ) : (
    <>
      <Stand who={STANDS_ON[seat]} />
      <NameTag side={seat}>You</NameTag>
    </>
  );
  return (
    <div className={styles.frame} data-theme="paper">
      <JoinedView
        left={seat === "left" ? mine : theirs}
        right={seat === "left" ? theirs : mine}
        guide={false}
      >
        {progress === "nobody" && (
          <p className={styles.poseText} aria-hidden="true">
            {promptText(poseOf(today))}
          </p>
        )}
      </JoinedView>
    </div>
  );
}

/** Pip waits on the left and Fig on the right, until the real two are there. */
const STANDS_ON: Readonly<Record<DuoSeat, Character>> = { left: "pip", right: "fig" };

function Stand({ who, children }: { readonly who: Character; readonly children?: ReactNode }) {
  return (
    <div className={styles.stand}>
      {children && <p>{children}</p>}
      <Mascot who={who} />
    </div>
  );
}

function TodaysPicture(
  props: Pick<TodayFrameProps, "seat" | "today" | "justOpened" | "onOpen"> & { access: Access },
) {
  const { access, seat, today, justOpened, onOpen } = props;
  const { photos } = useDayPhotos(access, [today], seat);
  const [both] = photos ?? [];
  return (
    <button
      type="button"
      className={styles.frame}
      onClick={onOpen}
      aria-label="Open today’s picture"
    >
      {both ? (
        <>
          <RowPhoto row={{ kind: "split", left: both.left, right: both.right }} alt="" />
          <span className={styles.date}>{formatDay(today)}</span>
          {justOpened && (
            <span className={styles.opening} data-side={seat === "left" ? "right" : "left"}>
              <Envelope className={styles.envelope} flapClassName={styles.flap} />
            </span>
          )}
        </>
      ) : (
        <span className={styles.undeveloped} />
      )}
    </button>
  );
}

/** Read back from the server, which also shows that it really arrived. */
function OwnHalfToday({
  access,
  seat,
  today,
}: Pick<TodayFrameProps, "seat" | "today"> & { access: Access }): ReactNode {
  const [photo, setPhoto] = useState<Blob | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: access is a new object after each refresh.
  useEffect(() => {
    let closed = false;
    readHalf(access, today, seat).then(
      (half) => !closed && setPhoto(half.photo),
      () => undefined,
    );
    return () => {
      closed = true;
    };
  }, [access.id, today, seat]);
  return photo ? <StillHalf photo={photo} label="Your half" /> : <HalfMessage>You</HalfMessage>;
}
