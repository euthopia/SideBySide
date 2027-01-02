import { seamPoseOf } from "@shared/booth/prompts.ts";
import type { Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { type ReactNode, useEffect, useState } from "react";
import { Envelope, SeamPoseGuide } from "../../art/index.ts";
import { type Duo, readHalf } from "../../days/index.ts";
import type { Access } from "../../sealed/index.ts";
import { StillHalf } from "../booth/halves/StillHalf.tsx";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import { HalfMessage, JoinedView, NameTag } from "../booth/stages/Viewfinder.tsx";
import type { Progress } from "./DuoHome.tsx";
import styles from "./days.module.css";
import { useDayPhotos } from "./useDayPhotos.ts";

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
  const pose = seamPoseOf(poseOf(today));
  const name = duo.partnerName ?? "Them";
  const theirs = (
    <>
      {progress === "theirs" ? (
        <Envelope className={styles.envelope} />
      ) : (
        <HalfMessage>{null}</HalfMessage>
      )}
      <NameTag side={seat === "left" ? "right" : "left"}>{name}</NameTag>
    </>
  );
  const mine = isMineIn ? (
    <OwnHalfToday access={duo.access} seat={seat} today={today} />
  ) : (
    <>
      <HalfMessage>{null}</HalfMessage>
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
        {pose && progress === "nobody" && (
          <SeamPoseGuide pose={pose} side="both" className={styles.poseOver} />
        )}
      </JoinedView>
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
