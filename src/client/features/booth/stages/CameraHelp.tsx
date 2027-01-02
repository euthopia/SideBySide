import type { ReactNode } from "react";
import { detectInAppBrowser, OpenInBrowserHelp } from "../../../app/browser-handoff/index.ts";
import { CarryOnByPhone, isAtComputer } from "../../../app/phone-handoff/index.ts";
import type { CameraFault } from "../../../booth/contracts.ts";
import { Button, ButtonLink, InlineNotice, ScreenTitle } from "../../../ui/index.ts";
import styles from "./CameraHelp.module.css";
import { explainFault } from "./camera-faults.ts";

interface CameraHelpProps {
  readonly fault: CameraFault;
  /** Trying again changed nothing. */
  readonly isStillSo?: boolean;
  readonly onRetry: () => void;
  /** Brings this person's place along to another browser or phone. */
  readonly continueAt: string;
  /** What can be done without a camera. */
  readonly instead?: ReactNode;
  readonly onLeave: () => void;
}

export function CameraHelp({
  fault,
  isStillSo = false,
  onRetry,
  continueAt,
  instead,
  onLeave,
}: CameraHelpProps) {
  const url = new URL(continueAt, window.location.origin).href;
  const { title, remedy } = explainFault(fault);
  const insideApp = detectInAppBrowser(navigator.userAgent) !== null;
  const canHandOver = !insideApp && isAtComputer();
  // Trying again is the better bet unless there is nothing to try.
  const phoneFirst = canHandOver && (fault === "missing" || fault === "unsupported");
  return (
    <main className={styles.help} data-theme="booth">
      <ScreenTitle title={title} className={styles.title} />
      {insideApp ? <OpenInBrowserHelp url={url} /> : <p>{remedy}</p>}
      {phoneFirst && <CarryOnByPhone url={url} />}
      {isStillSo && !insideApp && (
        <InlineNotice tone="problem">
          That didn’t change anything yet. Once you have changed the setting, reload this page.
        </InlineNotice>
      )}
      <Button variant={insideApp || phoneFirst ? "secondary" : "primary"} onClick={onRetry}>
        Try again
      </Button>
      {canHandOver && !phoneFirst && <CarryOnByPhone url={url} variant="secondary" />}
      {instead}
      <div className={styles.meanwhile}>
        <ButtonLink to="/sample" variant="quiet">
          Try a sample booth
        </ButtonLink>
        <ButtonLink to="/studio" variant="quiet">
          Look at the films and papers
        </ButtonLink>
      </div>
      <Button variant="quiet" onClick={onLeave}>
        Leave
      </Button>
    </main>
  );
}
