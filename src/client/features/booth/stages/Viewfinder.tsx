import { type ReactNode, useEffect, useRef, useState } from "react";
import type { PartnerView } from "../../../booth/contracts.ts";
import { type Character, Mascot } from "../../../mascots/index.ts";
import { useReducedMotion } from "../hooks/useMediaQuery.ts";
import styles from "./Viewfinder.module.css";

interface JoinedViewProps {
  /** The host's half, always on the left. */
  readonly left: ReactNode;
  /** The guest's half, always on the right. */
  readonly right: ReactNode;
  readonly guide: boolean;
  readonly children?: ReactNode;
}

/** Two halves meeting at the seam, in the same place and crop as they will print. */
export function JoinedView({ left, right, guide, children }: JoinedViewProps) {
  return (
    <div className={styles.view}>
      <div className={styles.half}>{left}</div>
      <div className={styles.half}>{right}</div>
      <div className={styles.seam} aria-hidden />
      {guide && <EyeLevel />}
      {children}
    </div>
  );
}

interface WholeViewProps {
  readonly guide: boolean;
  readonly children: ReactNode;
}

/** One camera filling the frame. */
export function WholeView({ guide, children }: WholeViewProps) {
  return (
    <div className={`${styles.view} ${styles.whole}`}>
      {children}
      {guide && <EyeLevel />}
    </div>
  );
}

/** Marks on the edges rather than a line across anyone's face. */
function EyeLevel() {
  return <div className={styles.eyeLevel} aria-hidden />;
}

/** Three by three, as on any camera. It goes inside either view, over the pictures. */
export function GridLines() {
  return <div className={styles.grid} data-testid="grid" aria-hidden />;
}

interface CameraFeedProps {
  readonly stream: MediaStream;
  readonly mirrored: boolean;
  readonly label: string;
  /** Holds the last picture on screen. */
  readonly frozen?: boolean;
}

export function CameraFeed({ stream, mirrored, label, frozen = false }: CameraFeedProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.srcObject = stream;
    return () => {
      video.srcObject = null;
    };
  }, [stream]);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (frozen) video.pause();
    // Playing can be refused while the page is in the background; `autoPlay` resumes it later.
    else video.play().catch(() => undefined);
  }, [frozen]);

  return (
    <video
      ref={ref}
      className={`${styles.feed} ${mirrored ? styles.mirrored : ""}`}
      aria-label={label}
      autoPlay
      muted
      playsInline
    />
  );
}

interface PartnerFeedProps {
  readonly view: PartnerView;
  readonly name: string;
  readonly frozen: boolean;
}

/** The other person, by video or by stills. Keeps the last picture up when the connection drops. */
export function PartnerFeed({ view, name, frozen }: PartnerFeedProps) {
  const [shown, setShown] = useState(view);
  if (view.kind !== "none" && view !== shown) setShown(view);
  const label = `${name}’s camera`;

  if (shown.kind === "stream") {
    return (
      <CameraFeed
        stream={shown.stream}
        mirrored={shown.mirrored}
        label={label}
        frozen={frozen || view.kind === "none"}
      />
    );
  }
  if (shown.kind === "stills") return <img className={styles.feed} src={shown.url} alt={label} />;
  return (
    <HalfMessage>
      {frozen ? `${name} isn’t connected right now` : `${name}’s camera is starting`}
    </HalfMessage>
  );
}

interface HalfMessageProps {
  /** Who keeps the place warm until the person is there. */
  readonly who?: Character;
  readonly children: ReactNode;
}

/** Paper in place of a picture. */
export function HalfMessage({ who, children }: HalfMessageProps) {
  return (
    <div className={styles.message}>
      {who && <Mascot who={who} className={styles.mascot} />}
      {children}
    </div>
  );
}

interface NameTagProps {
  readonly side: "left" | "right";
  readonly children: ReactNode;
}

export function NameTag({ side, children }: NameTagProps) {
  return <span className={`${styles.name} ${styles[side]}`}>{children}</span>;
}

/** The shutter: a white screen that also lights the face, or a red border around the frame. */
export function ShutterFlash({ bright }: { readonly bright: boolean }) {
  const reducedMotion = useReducedMotion();
  return (
    <div
      className={bright && !reducedMotion ? styles.flash : styles.border}
      data-testid="shutter"
      aria-hidden
    />
  );
}
