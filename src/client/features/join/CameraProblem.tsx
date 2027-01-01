import { detectInAppBrowser, OpenInBrowserHelp } from "../../app/browser-handoff/index.ts";
import type { CameraFault } from "../../booth/contracts.ts";
import { Button, CopyButton, Screen } from "../../ui/index.ts";
import { cameraPermissionSteps } from "./camera-permission.ts";

const TITLES: Readonly<Record<CameraFault, string>> = {
  denied: "The camera is switched off for this page",
  missing: "There’s no camera here",
  busy: "Another app has the camera",
  insecure: "The camera needs a secure page",
  unsupported: "This browser can’t open the camera",
};

const HELP: Readonly<Record<Exclude<CameraFault, "denied">, string>> = {
  missing: "We couldn’t find a camera on this device. Open the invitation on your phone instead.",
  busy: "Close video calls and other camera apps, then try again.",
  insecure: "Open the link again and make sure the address starts with https.",
  unsupported: "Copy the link and open it in an up-to-date Safari, Chrome or Firefox.",
};

interface CameraProblemProps {
  readonly fault: CameraFault;
  readonly onRetry: () => void;
  readonly onBack: () => void;
}

export function CameraProblem({ fault, onRetry, onBack }: CameraProblemProps) {
  const insideApp = detectInAppBrowser(navigator.userAgent) !== null;

  if (insideApp && fault !== "busy") {
    return (
      <Screen
        title="Open this in your browser"
        back={onBack}
        actions={
          <Button variant="quiet" onClick={onRetry}>
            Try the camera again
          </Button>
        }
      >
        <OpenInBrowserHelp />
      </Screen>
    );
  }

  return (
    <Screen
      title={TITLES[fault]}
      back={onBack}
      actions={
        <>
          <Button onClick={onRetry}>Try again</Button>
          <CopyButton text={window.location.href} label="Copy link" />
        </>
      }
    >
      <p>{fault === "denied" ? cameraPermissionSteps(navigator.userAgent) : HELP[fault]}</p>
      <p>The link still works, so you can also finish on another device.</p>
    </Screen>
  );
}
