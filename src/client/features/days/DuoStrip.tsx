import type { Day } from "@shared/days/calendar.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { useCallback, useMemo } from "react";
import { track } from "../../api/index.ts";
import type { StripContent } from "../../booth/contracts.ts";
import { type Duo, rememberDuo, stripProgress } from "../../days/index.ts";
import { InlineNotice, Screen, ScreenTitle } from "../../ui/index.ts";
import { useBoothFeedback } from "../booth/hooks/useBoothFeedback.ts";
import { useBoothPreferences } from "../booth/hooks/useBoothPreferences.ts";
import { useFormats } from "../booth/hooks/useFormats.ts";
import { useKeepsake } from "../booth/hooks/useKeepsake.ts";
import { useReveal } from "../booth/hooks/useReveal.ts";
import { useStripPrints } from "../booth/hooks/useStripPrints.ts";
import { KeepStage } from "../booth/stages/KeepStage.tsx";
import { RevealPrint } from "../booth/stages/RevealPrint.tsx";
import { SaveChoices } from "../booth/stages/SaveChoices.tsx";
import { ShareOnceAgreed } from "../booth/stages/ShareOnceAgreed.tsx";
import styles from "./days.module.css";
import { useDayPhotos } from "./useDayPhotos.ts";
import { formatPrintDays } from "./words.ts";

interface DuoStripProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  /** The four days on it. */
  readonly days: readonly Day[];
  readonly onLeave: () => void;
}

/** Four days together, out of the printer. */
export function DuoStrip({ duo, seat, days, onLeave }: DuoStripProps) {
  const { photos, failed } = useDayPhotos(duo.access, days, seat);
  const content = useMemo<StripContent | null>(
    () =>
      photos && {
        frame: "red-thread",
        film: "original",
        rows: photos.map(({ left, right }) => ({ kind: "split", left, right })),
        date: formatPrintDays(days),
        places: [],
        distance: null,
        firstStrip: false,
      },
    [photos, days],
  );
  const prints = useStripPrints(content);
  const formats = useFormats({});
  const keepsake = useKeepsake(prints, () => track({ name: "saved", mode: "none" }));
  const reveal = useReveal(useCallback(() => 0, []));
  const { preferences } = useBoothPreferences();
  const { print } = useBoothFeedback(preferences.sound);

  if (failed) {
    return (
      <Screen title="The strip didn’t print" back={onLeave}>
        <InlineNotice tone="problem">
          Some of its photos didn’t arrive. Check your connection, then go back and try again.
        </InlineNotice>
      </Screen>
    );
  }
  const finish = () => {
    reveal.finish();
    rememberDuo(duo.access.id, { stripsSeen: stripProgress(duo.finished, duo.days).strips });
  };
  return (
    <KeepStage
      onLeave={onLeave}
      print={
        <RevealPrint
          reveal={{ ...reveal, finish }}
          stripUrl={prints.strip.url}
          keepsake={keepsake}
          alt={`Four days of you and ${duo.partnerName}`}
          playSound={print}
        />
      }
    >
      {prints.strip.url && !reveal.printing && (
        <>
          <ScreenTitle title="Four days, one strip" className={styles.stripTitle} />
          <SaveChoices keepsake={keepsake} formats={formats} />
          <ShareOnceAgreed
            files={keepsake.files}
            partnerAgrees={photos?.every(({ partnerAgrees }) => partnerAgrees) ?? false}
          />
        </>
      )}
    </KeepStage>
  );
}
