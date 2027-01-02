import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { ApiError, knock, savedSeat, track } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import type { CameraFault } from "../../booth/contracts.ts";
import { Button, InlineNotice, Screen } from "../../ui/index.ts";
import { type CameraState, useCamera } from "../booth/hooks/useCamera.ts";
import { CameraProblem } from "./CameraProblem.tsx";
import { HalfPreview } from "./HalfPreview.tsx";
import { linkWithName } from "./name-in-link.ts";
import type { OpenInvitation } from "./useInvitation.ts";

interface CameraCheckProps {
  readonly invitation: OpenInvitation;
  readonly name: string;
  readonly onBack: () => void;
  /** The place went to someone else, or the invitation closed, before this person asked. */
  readonly onClosed: (status: "full" | "busy" | "unavailable") => void;
}

/** A private look in the mirror before asking to come in. Nothing leaves the phone until then. */
export function CameraCheck({ invitation, name, onBack, onClosed }: CameraCheckProps) {
  const [, navigate] = useLocation();
  const { state, retry } = useCamera(true);
  const { busy, problem, submit } = useSubmission();
  const { hostName, inviteKey, expiresAt } = invitation;
  useCountedOutcome(state);

  const askToJoin = () =>
    submit(async () => {
      try {
        const credentials = await knock({ inviteKey, name: name.trim() });
        savedSeat.save({ ...credentials, role: "guest", expiresAt, hostName });
        track({ name: "guest_knocked", mode: "live" });
        navigate("/booth");
      } catch (error) {
        const closed = closedStatus(error);
        if (!closed) throw error;
        onClosed(closed);
      }
    });

  if (state.status === "failed") {
    return (
      <CameraProblem
        fault={state.fault}
        url={linkWithName(inviteKey, name)}
        onRetry={retry}
        onBack={onBack}
      />
    );
  }

  return (
    <Screen
      title="Only you can see this"
      back={onBack}
      figure={
        <HalfPreview hostName={hostName} camera={state.status === "ready" ? state.camera : null} />
      }
      actions={
        <Button busy={busy} disabled={state.status !== "ready"} onClick={askToJoin}>
          Ask to join
        </Button>
      }
    >
      <p>
        You get the right half of every photo. {hostName} sees your name first, and your camera only
        after letting you in.
      </p>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}

function closedStatus(error: unknown): "full" | "busy" | "unavailable" | null {
  if (!(error instanceof ApiError)) return null;
  const { code } = error;
  return code === "full" || code === "busy" || code === "unavailable" ? code : null;
}

/** Counts whether the camera opened, once per outcome. */
function useCountedOutcome(state: CameraState) {
  const counted = useRef<CameraState["status"] | CameraFault | null>(null);
  useEffect(() => {
    if (state.status === counted.current) return;
    if (state.status === "ready") track({ name: "camera_ready", mode: "live" });
    if (state.status === "failed") track({ name: "camera_failed", mode: "live" });
    counted.current = state.status;
  }, [state.status]);
}
