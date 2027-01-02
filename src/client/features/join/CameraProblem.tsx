import { detectInAppBrowser, OpenInBrowserHelp } from "../../app/browser-handoff/index.ts";
import { CarryOnByPhone, isAtComputer } from "../../app/phone-handoff/index.ts";
import type { CameraFault } from "../../booth/contracts.ts";
import { Button, CopyButton, Screen } from "../../ui/index.ts";
import { explainFault } from "../booth/stages/camera-faults.ts";

interface CameraProblemProps {
  readonly fault: CameraFault;
  /** The invitation with this guest's name already filled in. */
  readonly url: string;
  readonly onRetry: () => void;
  readonly onBack: () => void;
}

export function CameraProblem({ fault, url, onRetry, onBack }: CameraProblemProps) {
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
        <OpenInBrowserHelp url={url} />
      </Screen>
    );
  }

  const { title, remedy } = explainFault(fault);
  return (
    <Screen
      title={title}
      back={onBack}
      actions={
        <>
          {isAtComputer() ? (
            <CarryOnByPhone url={url} />
          ) : (
            <CopyButton text={url} label="Copy link" />
          )}
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </>
      }
    >
      <p>{remedy}</p>
      <p>Your invitation still works, here or on another device.</p>
    </Screen>
  );
}
