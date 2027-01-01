import type { InviteLookup } from "@shared/room/protocol.ts";
import { useCallback, useEffect, useState } from "react";
import { lookupInvite, track } from "../../api/index.ts";
import { failureMessage } from "../../app/hooks/index.ts";

export type OpenInvitation = Extract<InviteLookup, { status: "open" }>;

export type Invitation =
  | InviteLookup
  | { readonly status: "looking" }
  /** Someone else has asked to join and the host has not answered yet. */
  | { readonly status: "busy" }
  | { readonly status: "failed"; readonly message: string };

interface InvitationControl {
  readonly invitation: Invitation;
  /** Records what the host's side answered later, such as the place having been taken. */
  readonly close: (status: "full" | "busy" | "unavailable") => void;
  readonly retry: () => void;
}

export function useInvitation(inviteKey: string): InvitationControl {
  const [invitation, setInvitation] = useState<Invitation>({ status: "looking" });
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt looks the invitation up again.
  useEffect(() => {
    let abandoned = false;
    setInvitation({ status: "looking" });
    lookupInvite(inviteKey).then(
      (found) => {
        if (abandoned) return;
        if (found.status === "open") track({ name: "invite_opened", mode: "live" });
        setInvitation(found);
      },
      (error: unknown) => {
        if (!abandoned) setInvitation({ status: "failed", message: failureMessage(error) });
      },
    );
    return () => {
      abandoned = true;
    };
  }, [inviteKey, attempt]);

  const close = useCallback(
    (status: "full" | "busy" | "unavailable") => setInvitation({ status }),
    [],
  );
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  return { invitation, close, retry };
}
