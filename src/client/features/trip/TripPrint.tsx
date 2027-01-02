import { useMemo, useState } from "react";
import { track } from "../../api/index.ts";
import type { StripContent, Style } from "../../booth/contracts.ts";
import { frameDetails, printRatio } from "../../strip/index.ts";
import { chosenStyle } from "../../style/index.ts";
import { placesOn, STOPS_PER_TRIP, type Stop } from "../../trip/index.ts";
import { Button, Dialog } from "../../ui/index.ts";
import { useBoothFeedback } from "../booth/hooks/useBoothFeedback.ts";
import { useBoothPreferences } from "../booth/hooks/useBoothPreferences.ts";
import { useFormats } from "../booth/hooks/useFormats.ts";
import { useKeepsake } from "../booth/hooks/useKeepsake.ts";
import { useReveal } from "../booth/hooks/useReveal.ts";
import { type StripPrints, useStripPrints } from "../booth/hooks/useStripPrints.ts";
import { formatPrintDate } from "../booth/print-date.ts";
import { DecorateStage } from "../booth/stages/DecorateStage.tsx";
import { FilmPicker } from "../booth/stages/FilmPicker.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import {
  AddStickers,
  EditAgainTool,
  KeepStage,
  MakeAnotherTool,
  NextSteps,
  Ready,
} from "../booth/stages/KeepStage.tsx";
import { NewLook, useNewLook } from "../booth/stages/NewLook.tsx";
import { PrivacyNote } from "../booth/stages/PrivacyNote.tsx";
import { RevealPrint } from "../booth/stages/RevealPrint.tsx";
import { SaveChoices } from "../booth/stages/SaveChoices.tsx";
import { ShareAfterAsking } from "../solo/ShareAfterAsking.tsx";
import { StickerTable, useStickers } from "../stickers/StickerTable.tsx";

const FIRST_STYLE: Style = { film: "original", frame: "blue-hour" };

interface TripPrintProps {
  readonly stops: readonly Stop[];
  readonly onLeave: () => void;
  readonly onStartAnother: () => void;
}

/** Paper, printer and keeping, for a trip of any length. */
export function TripPrint({ stops, onLeave, onStartAnother }: TripPrintProps) {
  const [style, setStyle] = useState<Style>(() => chosenStyle.get() ?? FIRST_STYLE);
  const [isPrinted, setPrinted] = useState(false);
  const shape = stops[0]?.shape ?? "landscape";
  const content = useMemo<StripContent>(
    () => ({
      ...style,
      shape,
      rows: stops.map(({ photo }) => ({ kind: "full", photo })),
      date: formatPrintDate(new Date()),
      places: placesOn(stops),
      distance: null,
      firstStrip: false,
    }),
    [style, stops, shape],
  );
  const names = useMemo(() => stops.map(({ place }) => place), [stops]);
  const prints = useStripPrints(content, { names, isDraft: !isPrinted });
  const ratio = printRatio(style.frame, stops.length, shape);

  if (isPrinted) {
    return (
      <TripKeep
        stops={stops}
        prints={prints}
        ratio={ratio}
        onEdit={() => setPrinted(false)}
        onLeave={onLeave}
        onStartAnother={onStartAnother}
      />
    );
  }
  const [sample] = content.rows;
  const change = (next: Partial<Style>) => setStyle((current) => ({ ...current, ...next }));
  return (
    <DecorateStage
      title="Choose a paper"
      strip={prints.strip}
      ratio={ratio}
      stripAlt={`Your trip on ${frameDetails[style.frame].name}`}
      onBack={onLeave}
      sections={[
        {
          name: "Paper",
          content: <FramePicker value={style.frame} onChange={(frame) => change({ frame })} />,
        },
        ...(sample
          ? [
              {
                name: "Film",
                content: (
                  <FilmPicker
                    value={style.film}
                    sample={sample}
                    onChange={(film) => change({ film })}
                  />
                ),
              },
            ]
          : []),
      ]}
      action={
        <Button
          onClick={() => {
            chosenStyle.set(style);
            setPrinted(true);
          }}
        >
          Print the strip
        </Button>
      }
    />
  );
}

interface TripKeepProps {
  readonly stops: readonly Stop[];
  readonly prints: StripPrints;
  readonly ratio: number;
  readonly onEdit: () => void;
  readonly onLeave: () => void;
  readonly onStartAnother: () => void;
}

const rightAway = () => 0;

function TripKeep({ stops, prints, ratio, onEdit, onLeave, onStartAnother }: TripKeepProps) {
  const reveal = useReveal(rightAway);
  const { preferences } = useBoothPreferences();
  const { print } = useBoothFeedback(preferences.sound);
  const formats = useFormats({
    shapes: stops.length === STOPS_PER_TRIP && stops[0]?.shape === "landscape",
    postcard: true,
  });
  const keepsake = useKeepsake(prints, () => track({ name: "saved", mode: "solo" }));
  // The same trip is one picture, however many times it is printed along the way.
  const newLook = useNewLook(`trip ${stops[0]?.photo.size}`, !reveal.printing);
  const stickers = useStickers();
  const [clearing, setClearing] = useState(false);

  if (stickers.picture) {
    return (
      <StickerTable
        picture={stickers.picture}
        stickers={stickers}
        alt="Your trip"
        afterwards={(files) => (
          <ShareAfterAsking label="Share with stickers" group={false} files={files} />
        )}
        onSaved={() => undefined}
        onLeave={stickers.close}
      />
    );
  }
  return (
    <KeepStage
      ratio={ratio}
      onLeave={onLeave}
      print={
        <RevealPrint
          reveal={reveal}
          stripUrl={prints.strip.url}
          keepsake={keepsake}
          alt="Your trip"
          playSound={print}
        />
      }
    >
      {!reveal.printing && (
        <>
          <Ready again={stickers.wasOpened} />
          <SaveChoices keepsake={keepsake} formats={formats} />
          <ShareAfterAsking label="Share" group={false} files={keepsake.files} />
          <NextSteps>
            <AddStickers keepsake={keepsake} onStart={stickers.open} />
            <EditAgainTool onClick={onEdit} />
            <MakeAnotherTool onClick={() => setClearing(true)} />
          </NextSteps>
          {newLook && <NewLook look={newLook} />}
          <PrivacyNote mode="solo" />
          <Dialog
            open={clearing}
            title="Start another trip?"
            onClose={() => setClearing(false)}
            actions={
              <>
                <Button onClick={onStartAnother}>Start another</Button>
                <Button variant="secondary" onClick={() => setClearing(false)}>
                  Keep this one
                </Button>
              </>
            }
          >
            <p>This trip’s photos are removed from the browser. Save anything you want first.</p>
          </Dialog>
        </>
      )}
    </KeepStage>
  );
}
