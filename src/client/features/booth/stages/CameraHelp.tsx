import { detectInAppBrowser, OpenInBrowserHelp } from "../../../app/browser-handoff/index.ts";
import type { CameraFault } from "../../../booth/contracts.ts";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import { cameraPermissionSteps } from "../../join/camera-permission.ts";
import styles from "./CameraHelp.module.css";

const TITLES: Readonly<Record<CameraFault, string>> = {
  denied: "The camera is switched off for this page",
  missing: "There’s no camera here",
  busy: "Another app has the camera",
  insecure: "The camera needs a secure page",
  unsupported: "This browser can’t open the camera",
};

const REMEDIES: Readonly<Record<Exclude<CameraFault, "denied">, string>> = {
  missing: "We couldn’t find a camera on this device. Plug one in, or use a phone instead.",
  busy: "Close video calls and other camera apps, then try again.",
  insecure: "Open this page again and make sure the address starts with https.",
  unsupported: "Use an up-to-date Safari, Chrome, Firefox or Edge.",
};

interface CameraHelpProps {
  readonly fault: CameraFault;
  readonly onRetry: () => void;
  /** Where to carry on in another browser. A live seat stays behind in this one. */
  readonly continueAt: string;
  readonly onLeave: () => void;
}

export function CameraHelp({ fault, onRetry, continueAt, onLeave }: CameraHelpProps) {
  const insideApp = detectInAppBrowser(navigator.userAgent) !== null;
  return (
    <main className={styles.help} data-theme="booth">
      <ScreenTitle title={TITLES[fault]} className={styles.title} />
      {insideApp ? (
        <OpenInBrowserHelp url={new URL(continueAt, window.location.origin).href} />
      ) : (
        <p>{fault === "denied" ? cameraPermissionSteps(navigator.userAgent) : REMEDIES[fault]}</p>
      )}
      <Button variant={insideApp ? "quiet" : "primary"} onClick={onRetry}>
        Try again
      </Button>
      <Button variant="quiet" onClick={onLeave}>
        Leave
      </Button>
    </main>
  );
}
