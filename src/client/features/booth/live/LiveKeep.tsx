import { partnerOf, type ShareMedium } from "@shared/booth/vocabulary.ts";
import type { RoomStep } from "@shared/ledger/protocol.ts";
import { type ReactNode, useCallback, useState } from "react";
import { savedSeat } from "../../../api/index.ts";
import { AnalyticsConsent } from "../../../app/analytics-consent/index.ts";
import type { LiveEnding, LiveSession } from "../../../booth/contracts.ts";
import { useIsOn } from "../../../switches/index.ts";
import { Button, ButtonLink, Dialog, InlineNotice } from "../../../ui/index.ts";
import { StickerTable } from "../../stickers/StickerTable.tsx";
import { SendStyle } from "../../studio/SendStyle.tsx";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { useKeepsake } from "../hooks/useKeepsake.ts";
import { useReveal } from "../hooks/useReveal.ts";
import type { StripPrints } from "../hooks/useStripPrints.ts";
import { SoundToggle } from "../stages/BoothTools.tsx";
import { GifKeepsake } from "../stages/GifKeepsake.tsx";
import { AddStickers, Extras, KeepStage, Ready } from "../stages/KeepStage.tsx";
import { NewLook, useNewLook } from "../stages/NewLook.tsx";
import { PrivacyNote } from "../stages/PrivacyNote.tsx";
import { RevealKeepsake } from "../stages/RevealKeepsake.tsx";
import { RevealPrint } from "../stages/RevealPrint.tsx";
import { SaveChoices } from "../stages/SaveChoices.tsx";
import styles from "./live.module.css";
import { ReportLink } from "./ReportLink.tsx";
import { partnerName, type SeatedRoom } from "./room-view.ts";
import { ShareTogether } from "./ShareTogether.tsx";

interface LiveKeepProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
  readonly prints: StripPrints;
  readonly booth: BoothEquipment;
  readonly countStep: (step: RoomStep) => void;
  readonly reconnecting: boolean;
  /** Set when the room has closed but the strip is still on this device. */
  readonly ending: LiveEnding | null;
  readonly inviteKey: string | undefined;
  readonly onLeave: () => void;
  readonly onMakeAnother: () => void;
}

/** The printer, then keeping and sharing. Everything here works from files already on this device. */
export function LiveKeep({
  seated,
  session,
  prints,
  booth,
  countStep,
  reconnecting,
  ending,
  inviteKey,
  onLeave,
  onMakeAnother,
}: LiveKeepProps) {
  const { room, seat } = seated;
  const { revealAt } = room;
  const name = partnerName(seated);
  const reveal = useReveal(
    useCallback(() => (revealAt ?? 0) - session.serverNow(), [revealAt, session]),
  );
  const [pictureId] = useState(() => `room ${savedSeat.load()?.roomId ?? revealAt}`);
  const newLook = useNewLook(pictureId, !reveal.printing);
  const canDoDays = useIsOn("days");
  const keepsake = useKeepsake(prints, () => countStep("saved"));
  const canAsk = !ending && !reconnecting && Boolean(room.people[partnerOf(seat)]?.connected);

  const sharing = (medium: ShareMedium, files: readonly File[]): ReactNode => (
    <ShareTogether
      medium={medium}
      agreement={room.sharing[medium]}
      seat={seat}
      partnerName={name}
      files={files}
      canAsk={canAsk}
      send={session.send}
      onShared={() => countStep("share_sheet_opened")}
    />
  );

  /** A partner may ask about something this person never made, and still needs an answer. */
  const unansweredQuestion = (medium: "gif" | "reveal"): ReactNode => {
    const agreement = room.sharing[medium];
    const isAsked = agreement.status === "requested" && agreement.by !== seat;
    return isAsked && !prints[medium].blob && sharing(medium, []);
  };

  const [stickering, setStickering] = useState<Blob | null>(null);
  if (stickering) {
    return (
      <StickerTable
        picture={stickering}
        alt={`The finished strip of you and ${name}`}
        afterwards={() => (
          <p className={`${styles.soft} ${styles.centred}`}>
            This copy is yours to keep. Show {name} before you post it, because you only agreed on
            the one without stickers.
          </p>
        )}
        onSaved={() => countStep("saved")}
        onLeave={() => setStickering(null)}
      />
    );
  }

  return (
    <KeepStage
      onLeave={onLeave}
      tools={<SoundToggle booth={booth} />}
      print={
        <RevealPrint
          reveal={reveal}
          stripUrl={prints.strip.url}
          keepsake={keepsake}
          alt={`The finished strip of you and ${name}`}
          playSound={booth.feedback.print}
        />
      }
    >
      {!reveal.printing && (
        <>
          <Ready />
          {ending && (
            <InlineNotice tone="info">
              {ending === "partner-left" ? `${name} has left, and the` : "The"} booth is closed.
              Save your strip before you close this page.
            </InlineNotice>
          )}
          <SaveChoices keepsake={keepsake} />
          {newLook && <NewLook look={newLook} />}
          {sharing("strip", keepsake.files)}
          {keepsake.attempt && <AnalyticsConsent />}
          {unansweredQuestion("reveal")}
          {unansweredQuestion("gif")}
          <Extras>
            <AddStickers keepsake={keepsake} onStart={setStickering} />
            <RevealKeepsake
              prints={prints}
              onSave={(files) => void keepsake.save(files)}
              sharing={(files) => sharing("reveal", files)}
            />
            <GifKeepsake
              prints={prints}
              onSave={(files) => void keepsake.save(files)}
              sharing={(files) => sharing("gif", files)}
            />
            {!ending && (
              <EditAgain
                partnerName={name}
                disabled={reconnecting}
                onConfirm={() => session.send({ type: "edit-again" })}
              />
            )}
            <Button variant="secondary" onClick={onMakeAnother}>
              Make another
            </Button>
            <SendStyle style={room.look} />
          </Extras>
          {canDoDays && (
            <div className={styles.everyDay}>
              <p>Want to see {name} every day? Take half a photo each, whenever you’re free.</p>
              <ButtonLink to="/days" variant="quiet">
                Try Day by Day
              </ButtonLink>
            </div>
          )}
          <div>
            <PrivacyNote mode="live" />
            <p className={`${styles.soft} ${styles.centred}`}>
              Nobody can stop a screenshot, or take back a copy that’s already saved.
            </p>
            <ReportLink inviteKey={inviteKey} />
          </div>
        </>
      )}
    </KeepStage>
  );
}

interface EditAgainProps {
  readonly partnerName: string;
  readonly disabled: boolean;
  readonly onConfirm: () => void;
}

/** Reopening the strip reopens it for both, so it says so first. */
function EditAgain({ partnerName: name, disabled, onConfirm }: EditAgainProps) {
  const [asking, setAsking] = useState(false);
  return (
    <div>
      <Button variant="secondary" disabled={disabled} onClick={() => setAsking(true)}>
        Edit again
      </Button>
      <Dialog
        open={asking}
        title="Change the strip?"
        onClose={() => setAsking(false)}
        actions={
          <>
            <Button onClick={onConfirm}>Change it</Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              Leave it as it is
            </Button>
          </>
        }
      >
        <p>
          It opens again for {name} too. You’ll both approve the new version, and decide about
          sharing again.
        </p>
      </Dialog>
    </div>
  );
}
