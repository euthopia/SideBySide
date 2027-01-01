import { partnerOf } from "@shared/booth/vocabulary.ts";
import type { Participant } from "@shared/room/state.ts";
import { Check } from "lucide-react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { Button } from "../../../ui/index.ts";
import { PrivacyNote } from "../stages/PrivacyNote.tsx";
import { ShootingSettings } from "../stages/ShootingSettings.tsx";
import styles from "./live.module.css";
import { noticeText, partnerName, type SeatedRoom } from "./room-view.ts";

interface FramingControlsProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly canBeReady: boolean;
}

/** Settings for the host, readiness for both, and the host's start. */
export function FramingControls({ seated, session, canBeReady }: FramingControlsProps) {
  const { room, seat } = seated;
  const isHost = seat === "host";
  const name = partnerName(seated);
  const ready = room.people[seat]?.ready ?? false;
  const partner = room.people[partnerOf(seat)];
  const bothReady = ready && Boolean(partner?.ready && partner.connected);

  const own = (
    <Button
      variant={ready ? "secondary" : "primary"}
      aria-pressed={ready}
      disabled={!canBeReady}
      icon={ready && <Check size={20} strokeWidth={1.5} aria-hidden />}
      onClick={() => session.send({ type: "set-ready", ready: !ready })}
    >
      {ready ? "Ready" : "I’m ready"}
    </Button>
  );
  const theirs = <PartnerReadiness name={name} person={partner} />;

  return (
    <>
      <ShootingSettings
        countdown={room.countdown}
        mood={room.mood}
        {...(isHost && {
          onCountdown: (seconds) => session.send({ type: "set-countdown", seconds }),
          onMood: (mood) => session.send({ type: "set-mood", mood }),
        })}
      />
      {/* Each person's status sits under their own half of the frame. */}
      <div className={styles.halves}>
        {isHost ? own : theirs}
        {isHost ? theirs : own}
      </div>
      <div className={styles.go}>
        {isHost && bothReady ? (
          <Button onClick={() => session.send({ type: "start" })}>Start</Button>
        ) : (
          <p className={`${styles.soft} ${styles.centred}`} role="status">
            {(!bothReady && noticeText(seated)) || nextStep({ isHost, bothReady, name })}
          </p>
        )}
      </div>
      <PrivacyNote mode="live" />
    </>
  );
}

function nextStep(room: { isHost: boolean; bothReady: boolean; name: string }): string {
  if (room.isHost) return "You can start once you’re both ready.";
  return room.bothReady
    ? `You’re both ready. ${room.name} starts the photos.`
    : `${room.name} starts once you’re both ready.`;
}

interface PartnerReadinessProps {
  readonly name: string;
  readonly person: Participant | null;
}

function PartnerReadiness({ name, person }: PartnerReadinessProps) {
  const here = person?.connected ? person : null;
  return (
    <p className={styles.partner} role="status">
      {here?.ready && <Check size={20} strokeWidth={1.5} aria-hidden />}
      {here
        ? `${name} is ${here.ready ? "ready" : "lining up"}`
        : `${name} lost the connection. Their place is saved.`}
    </p>
  );
}
