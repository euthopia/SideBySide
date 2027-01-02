import { Eye, EyeOff } from "lucide-react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { useIsOn } from "../../../switches/index.ts";
import { Button } from "../../../ui/index.ts";
import styles from "./live.module.css";
import type { SeatedRoom } from "./room-view.ts";

interface SecretPoseProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
}

/** The host's switch. The guest only needs to know that a curtain is coming. */
export function SecretPose({ seated: { room, seat }, session }: SecretPoseProps) {
  const isOffered = useIsOn("secret-pose");
  const { secret } = room;
  if (seat === "guest") {
    return secret && <p className={styles.soft}>Secret Pose is on. You won’t see each other.</p>;
  }
  if (!isOffered && !secret) return null;
  const Icon = secret ? EyeOff : Eye;
  return (
    <Button
      variant="quiet"
      aria-pressed={secret}
      icon={<Icon size={16} strokeWidth={1.5} aria-hidden />}
      onClick={() => session.send({ type: "set-secret", secret: !secret })}
    >
      {secret ? "Secret Pose: on" : "Secret Pose"}
    </Button>
  );
}
