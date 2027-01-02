import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import { useState } from "react";
import { track } from "../../api/index.ts";
import { AnalyticsConsent } from "../../app/analytics-consent/index.ts";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { printRatio } from "../../strip/index.ts";
import { Button } from "../../ui/index.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useKeepsake } from "../booth/hooks/useKeepsake.ts";
import { useReveal } from "../booth/hooks/useReveal.ts";
import type { StripPrints } from "../booth/hooks/useStripPrints.ts";
import { SoundToggle } from "../booth/stages/BoothTools.tsx";
import { GifKeepsake } from "../booth/stages/GifKeepsake.tsx";
import { AddStickers, Extras, KeepStage, Ready } from "../booth/stages/KeepStage.tsx";
import { NewLook, useNewLook } from "../booth/stages/NewLook.tsx";
import { PrivacyNote } from "../booth/stages/PrivacyNote.tsx";
import { RevealPrint } from "../booth/stages/RevealPrint.tsx";
import { SaveChoices } from "../booth/stages/SaveChoices.tsx";
import { YourTurn } from "../sample/YourTurn.tsx";
import { StickerTable } from "../stickers/StickerTable.tsx";
import { SendStyle } from "../studio/SendStyle.tsx";
import { FarAwayOffer } from "./FarAwayOffer.tsx";
import { ShareAfterAsking } from "./ShareAfterAsking.tsx";

interface SoloKeepProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly prints: StripPrints;
  readonly booth: BoothEquipment;
  /** The same for this strip however often it is edited, and new for the next. Null for a sample. */
  readonly pictureId: string | null;
  readonly onMakeAnother: () => void;
  readonly onLeave: () => void;
}

const rightAway = () => 0;

export function SoloKeep({
  snapshot,
  session,
  prints,
  booth,
  pictureId,
  onMakeAnother,
  onLeave,
}: SoloKeepProps) {
  const { group } = snapshot;
  const reveal = useReveal(rightAway);
  const isSample = pictureId === null;
  const [saved, setSaved] = useState(false);
  const keepsake = useKeepsake(prints, () => {
    setSaved(true);
    if (!isSample) track({ name: "saved", mode: "solo" });
  });

  const newLook = useNewLook(pictureId, !reveal.printing);
  const [stickering, setStickering] = useState<Blob | null>(null);
  if (stickering) {
    return (
      <StickerTable
        picture={stickering}
        alt="Your finished strip"
        afterwards={(files) => (
          <ShareAfterAsking label="Share with stickers" group={group} files={files} />
        )}
        onSaved={() => setSaved(true)}
        onLeave={() => setStickering(null)}
      />
    );
  }

  return (
    <KeepStage
      ratio={printRatio(snapshot.look.frame, snapshot.photos.length)}
      onLeave={onLeave}
      tools={<SoundToggle booth={booth} />}
      print={
        <RevealPrint
          reveal={reveal}
          stripUrl={prints.strip.url}
          keepsake={keepsake}
          alt="Your finished strip"
          playSound={booth.feedback.print}
        />
      }
    >
      {!reveal.printing && (
        <>
          <Ready />
          <SaveChoices keepsake={keepsake} hasShapes={snapshot.photos.length === SHOTS_PER_STRIP} />
          {newLook && <NewLook look={newLook} />}
          <ShareAfterAsking label="Share" group={group} files={keepsake.files} />
          {isSample ? <YourTurn /> : saved && <FarAwayOffer />}
          {keepsake.attempt && !isSample && <AnalyticsConsent />}
          <Extras>
            <AddStickers keepsake={keepsake} onStart={setStickering} />
            <GifKeepsake
              prints={prints}
              onSave={(files) => void keepsake.save(files)}
              sharing={(files) => (
                <ShareAfterAsking label="Share GIF" group={group} files={files} />
              )}
            />
            <Button variant="secondary" onClick={session.editAgain}>
              Edit again
            </Button>
            <Button variant="secondary" onClick={onMakeAnother}>
              Make another
            </Button>
            <SendStyle style={snapshot.look} />
          </Extras>
          <PrivacyNote mode="solo" />
        </>
      )}
    </KeepStage>
  );
}
