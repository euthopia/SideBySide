import { type Pace, partnerOf } from "@shared/booth/vocabulary.ts";
import type { Participant } from "@shared/room/state.ts";
import { Check } from "lucide-react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { Button } from "../../../ui/index.ts";
import { MOOD_NAMES } from "../stages/MoodField.tsx";
import { PaceField } from "../stages/PaceField.tsx";
import { PrivacyNote } from "../stages/PrivacyNote.tsx";
import { SlideShutter } from "../stages/SlideShutter.tsx";
import styles from "./live.module.css";
import { noticeText, partnerName, type SeatedRoom } from "./room-view.ts";

const PACE_WORDS: Readonly<Record<Pace, string>> = {
  step: "one by one",
  auto: "one after another",
};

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

  const hasBegun = room.slots.some((slot) => slot.kept);
  const canStart = isHost && bothReady && !hasBegun;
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
      {!isHost && (
        <p className={`${styles.soft} ${styles.centred}`}>
          {room.secret
            ? "Secret Pose is on. You won’t see each other."
            : `${MOOD_NAMES[room.mood]} poses, ${room.countdown} seconds for each, ${PACE_WORDS[room.pace]}`}
        </p>
      )}
      {/* Once they are both ready the pace is settled, and the start needs the room. */}
      {isHost && !hasBegun && !canStart && !room.secret && (
        <PaceField pace={room.pace} onChange={(pace) => session.send({ type: "set-pace", pace })} />
      )}
      {/* Each person's status sits under their own half of the frame. */}
      <div className={styles.halves}>
        {isHost ? own : theirs}
        {isHost ? theirs : own}
      </div>
      <div className={styles.go}>
        {canStart ? (
          <SlideShutter onShoot={() => session.send({ type: "start" })}>
            Slide to start
          </SlideShutter>
        ) : (
          <p className={`${styles.soft} ${styles.centred}`} role="status">
            {(!bothReady && noticeText(seated)) || nextStep({ isHost, bothReady, hasBegun, name })}
          </p>
        )}
      </div>
      <PrivacyNote mode="live" />
    </>
  );
}

interface NextStep {
  readonly isHost: boolean;
  readonly bothReady: boolean;
  readonly hasBegun: boolean;
  readonly name: string;
}

function nextStep(room: NextStep): string {
  if (room.hasBegun) return "The next photo starts once you’re both ready.";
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
