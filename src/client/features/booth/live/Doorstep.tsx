import { AnalyticsConsent } from "../../../app/analytics-consent/index.ts";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import type { CameraState } from "../hooks/useCamera.ts";
import { BoothLayout } from "../stages/BoothLayout.tsx";
import { PrivacyNote } from "../stages/PrivacyNote.tsx";
import { HalfMessage } from "../stages/Viewfinder.tsx";
import { OwnHalf, SeatedFrame } from "./LiveFrame.tsx";
import styles from "./live.module.css";

interface DoorstepProps {
  readonly camera: CameraState;
  readonly hostName: string | null;
  readonly onCancel: () => void;
}

/** A guest who has knocked. Nobody can see them yet, and this screen says so. */
export function Doorstep({ camera, hostName, onCancel }: DoorstepProps) {
  return (
    <BoothLayout
      onLeave={onCancel}
      cue={
        <div role="status">
          <ScreenTitle
            title={hostName ? `Waiting for ${hostName} to let you in` : "Waiting to be let in"}
            className={styles.title}
          />
          <p>Only you can see your camera until then.</p>
        </div>
      }
      picture={
        <SeatedFrame
          seat="guest"
          guide={false}
          mine={<OwnHalf seat="guest" camera={camera} />}
          theirs={
            <HalfMessage who="pip">{`${hostName ?? "Your host"} will be on this side`}</HalfMessage>
          }
        />
      }
      controls={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <PrivacyNote mode="live" />
          <AnalyticsConsent />
        </>
      }
    />
  );
}
