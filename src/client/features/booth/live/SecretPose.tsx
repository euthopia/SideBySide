import { Eye, EyeOff } from "lucide-react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { useIsOn } from "../../../switches/index.ts";
import { Tool } from "../stages/Dock.tsx";
import type { SeatedRoom } from "./room-view.ts";

interface SecretPoseProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
}

/** The host's switch for hiding the two of them from each other while they shoot. */
export function SecretPose({ seated: { room }, session }: SecretPoseProps) {
  const isOffered = useIsOn("secret-pose");
  const { secret } = room;
  if (!isOffered && !secret) return null;
  const Icon = secret ? EyeOff : Eye;
  return (
    <Tool
      icon={<Icon size={20} strokeWidth={1.5} aria-hidden />}
      label="Secret"
      name="Secret Pose"
      on={secret}
      onClick={() => session.send({ type: "set-secret", secret: !secret })}
    />
  );
}
