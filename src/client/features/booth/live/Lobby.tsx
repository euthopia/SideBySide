import type { Knock, RoomState } from "@shared/room/state.ts";
import { Share } from "lucide-react";
import { useEffect } from "react";
import { AnalyticsConsent } from "../../../app/analytics-consent/index.ts";
import { Mascot } from "../../../mascots/index.ts";
import { Button, CopyButton, InlineNotice, ScreenTitle } from "../../../ui/index.ts";
import { INVITE_CARDS } from "../../invite/cards.ts";
import { InviteTicket } from "../../invite/InviteTicket.tsx";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { BoothLayout } from "../stages/BoothLayout.tsx";
import { BoothTools } from "../stages/BoothTools.tsx";
import { HalfMessage } from "../stages/Viewfinder.tsx";
import { OwnHalf, SeatedFrame } from "./LiveFrame.tsx";
import styles from "./live.module.css";
import { ReportLink } from "./ReportLink.tsx";
import { type Invitation, inviteLink } from "./useInvitation.ts";

interface LobbyProps {
  readonly room: RoomState;
  readonly invitation: Invitation;
  readonly booth: BoothEquipment;
  readonly reconnecting: boolean;
  readonly onAdmit: (knockId: string) => void;
  readonly onTurnAway: (knockId: string) => void;
  readonly onLeave: () => void;
}

/** The host alone. Their invitation lies in the half of the frame it is meant to fill. */
export function Lobby({
  room,
  invitation,
  booth,
  reconnecting,
  onAdmit,
  onTurnAway,
  onLeave,
}: LobbyProps) {
  const { camera, feedback } = booth;
  const { knock } = room;
  const knockId = knock?.id;

  useEffect(() => {
    if (knockId) feedback.knock();
  }, [knockId, feedback]);

  return (
    <BoothLayout
      onLeave={onLeave}
      offline={reconnecting}
      tools={
        <BoothTools booth={booth} onSwitchCamera={camera.switchFacing}>
          <ReportLink inviteKey={invitation.current?.inviteKey} />
        </BoothTools>
      }
      cue={
        <div aria-live="polite">
          <ScreenTitle
            title={knock ? `${knock.name} would like to come in` : "Invite your other half"}
            className={styles.title}
          />
          <p>
            {knock
              ? "You’ll see each other as soon as you let them in."
              : "Only you can see your camera for now."}
          </p>
        </div>
      }
      picture={
        <SeatedFrame
          seat="host"
          guide={booth.preferences.guide}
          mine={<OwnHalf seat="host" camera={camera.state} />}
          theirs={
            knock ? (
              <HalfMessage who="fig">{`${knock.name} is at the door`}</HalfMessage>
            ) : (
              <div className={styles.ticket}>
                <InviteTicket card={room.card} from={room.people.host?.name} />
                <Mascot who="fig" className={styles.beside} />
              </div>
            )
          }
        />
      }
      controls={
        knock ? (
          <Answer knock={knock} onAdmit={onAdmit} onTurnAway={onTurnAway} />
        ) : (
          <>
            <InvitationControls room={room} invitation={invitation} />
            <AnalyticsConsent />
          </>
        )
      }
    />
  );
}

interface AnswerProps {
  readonly knock: Knock;
  readonly onAdmit: (knockId: string) => void;
  readonly onTurnAway: (knockId: string) => void;
}

function Answer({ knock, onAdmit, onTurnAway }: AnswerProps) {
  return (
    <>
      <Button onClick={() => onAdmit(knock.id)}>Let in</Button>
      <Button variant="secondary" onClick={() => onTurnAway(knock.id)}>
        Not now
      </Button>
    </>
  );
}

type InvitationControlsProps = Pick<LobbyProps, "room" | "invitation">;

function InvitationControls({ room, invitation }: InvitationControlsProps) {
  const { current, replacing, failed, replace } = invitation;
  const failure = failed && (
    <InlineNotice tone="problem">
      A new link couldn’t be made. Check your connection and try again.
    </InlineNotice>
  );

  if (!current) {
    return (
      <>
        <p>This device no longer has the link. Making a new one switches the old one off.</p>
        <Button busy={replacing} onClick={replace}>
          Make a new link
        </Button>
        {failure}
      </>
    );
  }

  const link = inviteLink(current);
  const { message } = INVITE_CARDS[room.card];
  const canOpenShareMenu = "share" in navigator;
  return (
    <>
      <div className={styles.invite}>
        <p className={styles.code}>
          <span className="visually-hidden">Code </span>
          {current.code}
        </p>
        <p className={styles.soft}>Open until {formatExpiry(current.expiresAt)}</p>
      </div>
      {canOpenShareMenu && (
        <Button
          icon={<Share size={20} strokeWidth={1.5} aria-hidden />}
          // Closing the menu rejects, which needs no answer. Copying is right below.
          onClick={() => navigator.share({ text: message, url: link }).catch(() => undefined)}
        >
          Share invite
        </Button>
      )}
      <CopyButton
        key={link}
        text={link}
        label="Copy link"
        variant={canOpenShareMenu ? "secondary" : "primary"}
      />
      <Button variant="quiet" busy={replacing} onClick={replace}>
        Replace this link
      </Button>
      {failure}
    </>
  );
}

const formatExpiry = (expiresAt: number): string =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(expiresAt);
