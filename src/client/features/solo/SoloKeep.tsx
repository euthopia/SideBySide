import { useState } from "react";
import { track } from "../../api/index.ts";
import { AnalyticsConsent } from "../../app/analytics-consent/index.ts";
import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button, ScreenTitle } from "../../ui/index.ts";
import type { BoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useKeepsake } from "../booth/hooks/useKeepsake.ts";
import { useReveal } from "../booth/hooks/useReveal.ts";
import type { StripPrints } from "../booth/hooks/useStripPrints.ts";
import { SoundToggle } from "../booth/stages/BoothTools.tsx";
import { GifKeepsake } from "../booth/stages/GifKeepsake.tsx";
import { KeepStage } from "../booth/stages/KeepStage.tsx";
import { PrivacyNote } from "../booth/stages/PrivacyNote.tsx";
import { RevealPrint } from "../booth/stages/RevealPrint.tsx";
import { SaveChoices } from "../booth/stages/SaveChoices.tsx";
import { FarAwayOffer } from "./FarAwayOffer.tsx";
import { ShareAfterAsking } from "./ShareAfterAsking.tsx";
import styles from "./SoloKeep.module.css";

interface SoloKeepProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly prints: StripPrints;
  readonly booth: BoothEquipment;
  readonly onLeave: () => void;
}

const rightAway = () => 0;

export function SoloKeep({ snapshot, session, prints, booth, onLeave }: SoloKeepProps) {
  const { group } = snapshot;
  const reveal = useReveal(rightAway);
  const [saved, setSaved] = useState(false);
  const keepsake = useKeepsake(prints, () => {
    setSaved(true);
    track({ name: "saved", mode: "solo" });
  });
  const canMakeGif = useIsOn("gif");
  const [, secondCopy] = keepsake.files;

  return (
    <KeepStage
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
          <ScreenTitle title="Your strip is ready" className={styles.title} />
          <SaveChoices keepsake={keepsake} />
          <ShareAfterAsking
            label={secondCopy ? "Send second copy" : "Share"}
            group={group}
            files={secondCopy ? [secondCopy] : keepsake.files}
          />
          {saved && <FarAwayOffer />}
          {keepsake.attempt && <AnalyticsConsent />}
          {canMakeGif && (
            <GifKeepsake
              gif={prints.gif}
              onRequest={() => prints.request("gif")}
              onSave={(files) => void keepsake.save(files)}
              sharing={(files) => (
                <ShareAfterAsking label="Share GIF" group={group} files={files} />
              )}
            />
          )}
          <div className={styles.afterwards}>
            <Button variant="quiet" onClick={reveal.replay}>
              Print it again
            </Button>
            <Button variant="quiet" onClick={session.editAgain}>
              Edit again
            </Button>
            <Button variant="quiet" onClick={session.startOver}>
              Make another
            </Button>
          </div>
          <PrivacyNote mode="solo" />
        </>
      )}
    </KeepStage>
  );
}
