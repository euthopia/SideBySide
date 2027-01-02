import { SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import type { ReactNode } from "react";
import { track } from "../../api/index.ts";
import { AnalyticsConsent } from "../../app/analytics-consent/index.ts";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { printRatio } from "../../strip/index.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useFormats } from "../booth/hooks/useFormats.ts";
import { useKeepsake } from "../booth/hooks/useKeepsake.ts";
import { useReveal } from "../booth/hooks/useReveal.ts";
import type { CoverChoice, StripPrints } from "../booth/hooks/useStripPrints.ts";
import { SoundToggle } from "../booth/stages/BoothTools.tsx";
import {
  AddStickers,
  EditAgainTool,
  KeepStage,
  MakeAnotherTool,
  NextSteps,
  Ready,
  RetakeTool,
} from "../booth/stages/KeepStage.tsx";
import { NewLook, useNewLook } from "../booth/stages/NewLook.tsx";
import { PrivacyNote } from "../booth/stages/PrivacyNote.tsx";
import { RevealPrint } from "../booth/stages/RevealPrint.tsx";
import { SaveChoices } from "../booth/stages/SaveChoices.tsx";
import { YourTurn } from "../sample/YourTurn.tsx";
import { StickerTable, useStickers } from "../stickers/StickerTable.tsx";
import { SendStyleTool } from "../studio/SendStyleTool.tsx";
import { CoverChoices } from "./CoverChoices.tsx";
import { FarAwayOffer } from "./FarAwayOffer.tsx";
import { ShareAfterAsking } from "./ShareAfterAsking.tsx";

interface SoloKeepProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly prints: StripPrints;
  readonly cover: CoverChoice;
  readonly onCover: (change: Partial<CoverChoice>) => void;
  readonly booth: BoothEquipment;
  /** The same for this strip however often it is edited, and new for the next. Null for a sample. */
  readonly pictureId: string | null;
  readonly isSaved: boolean;
  readonly onSaved: () => void;
  readonly onMakeAnother: () => void;
  readonly onLeave: () => void;
  /** Takes the place of our own suggestions. */
  readonly afterwards?: ReactNode;
}

const rightAway = () => 0;

export function SoloKeep({
  snapshot,
  session,
  prints,
  cover,
  onCover,
  booth,
  pictureId,
  isSaved,
  onSaved,
  onMakeAnother,
  onLeave,
  afterwards,
}: SoloKeepProps) {
  const { group } = snapshot;
  const reveal = useReveal(rightAway);
  const isSample = pictureId === null;
  const formats = useFormats({
    shapes: snapshot.photos.length === SHOTS_PER_STRIP && snapshot.shape === "landscape",
    cover: !group,
  });
  const keepsake = useKeepsake(prints, () => {
    onSaved();
    if (!isSample) track({ name: "saved", mode: "solo" });
  });

  const newLook = useNewLook(pictureId, !reveal.printing);
  const stickers = useStickers();
  if (stickers.picture) {
    return (
      <StickerTable
        picture={stickers.picture}
        stickers={stickers}
        alt="Your finished strip"
        afterwards={(files) => (
          <ShareAfterAsking label="Share with stickers" group={group} files={files} />
        )}
        onSaved={onSaved}
        onLeave={stickers.close}
      />
    );
  }

  return (
    <KeepStage
      ratio={printRatio(snapshot.look.frame, snapshot.photos.length, snapshot.shape)}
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
          <Ready again={stickers.wasOpened} />
          <SaveChoices keepsake={keepsake} formats={formats}>
            {keepsake.format === "cover" && (
              <CoverChoices cover={cover} photos={snapshot.photos.length} onChange={onCover} />
            )}
          </SaveChoices>
          <ShareAfterAsking label="Share" group={group} files={keepsake.files} />
          {afterwards}
          <NextSteps>
            <AddStickers keepsake={keepsake} onStart={stickers.open} />
            <RetakeTool onClick={session.backToReview} />
            <EditAgainTool onClick={session.editAgain} />
            <MakeAnotherTool onClick={onMakeAnother} />
            <SendStyleTool style={snapshot.look} />
          </NextSteps>
          {newLook && <NewLook look={newLook} />}
          {isSample ? <YourTurn /> : isSaved && !afterwards && <FarAwayOffer />}
          {keepsake.attempt && !isSample && <AnalyticsConsent />}
          <PrivacyNote mode="solo" />
        </>
      )}
    </KeepStage>
  );
}
