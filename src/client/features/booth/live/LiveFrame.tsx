import { seamPoseOf } from "@shared/booth/prompts.ts";
import { partnerOf, type Seat } from "@shared/booth/vocabulary.ts";
import type { ReactNode } from "react";
import { SeamPoseGuide } from "../../../art/index.ts";
import type { PartnerView } from "../../../booth/contracts.ts";
import type { CameraState } from "../hooks/useCamera.ts";
import type { PoseCoaching } from "../hooks/usePoseCoach.ts";
import { CoachTip } from "../stages/CoachTip.tsx";
import {
  CameraFeed,
  HalfMessage,
  JoinedView,
  NameTag,
  PartnerFeed,
} from "../stages/Viewfinder.tsx";
import styles from "./LiveFrame.module.css";

/** The host is on the left on every screen and in print. */
export const sideOf = (seat: Seat): "left" | "right" => (seat === "host" ? "left" : "right");

interface SeatedFrameProps {
  readonly seat: Seat;
  readonly mine: ReactNode;
  readonly theirs: ReactNode;
  readonly guide: boolean;
  readonly children?: ReactNode;
}

/** Puts each half on its own side. */
export function SeatedFrame({ seat, mine, theirs, guide, children }: SeatedFrameProps) {
  const halves = seat === "host" ? { left: mine, right: theirs } : { left: theirs, right: mine };
  return (
    <JoinedView {...halves} guide={guide}>
      {children}
    </JoinedView>
  );
}

interface OwnHalfProps {
  readonly seat: Seat;
  readonly camera: CameraState;
  readonly coaching?: PoseCoaching | null;
}

export function OwnHalf({ seat, camera, coaching }: OwnHalfProps) {
  return (
    <>
      {camera.status === "ready" ? (
        <CameraFeed
          stream={camera.camera.stream}
          mirrored={camera.camera.mirrored}
          label="Your camera"
        />
      ) : (
        <HalfMessage>Your camera is starting</HalfMessage>
      )}
      {coaching && <CoachTip {...coaching} />}
      <NameTag side={sideOf(seat)}>You</NameTag>
    </>
  );
}

interface PartnerHalfProps {
  readonly seat: Seat;
  readonly view: PartnerView;
  readonly name: string;
  /** The last picture is being held because either side lost its connection. */
  readonly frozen: boolean;
}

export function PartnerHalf({ seat, view, name, frozen }: PartnerHalfProps) {
  return (
    <>
      <PartnerFeed view={view} name={name} frozen={frozen} />
      <NameTag side={sideOf(partnerOf(seat))}>{frozen ? `${name}, reconnecting` : name}</NameTag>
    </>
  );
}

/** The outlines both people fit a shared pose to. */
export function SeamGuide({ promptId }: { readonly promptId: string }) {
  const pose = seamPoseOf(promptId);
  return pose && <SeamPoseGuide pose={pose} side="both" className={styles.guide} />;
}
