import { useMemo } from "react";
import type { SoloSession, SoloSnapshot, StripRow } from "../../booth/contracts.ts";
import { frameDetails, printRatio } from "../../strip/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button } from "../../ui/index.ts";
import type { Rendered } from "../booth/hooks/useRendered.ts";
import { CityField } from "../booth/stages/CityField.tsx";
import { DecorateStage } from "../booth/stages/DecorateStage.tsx";
import { FilmPicker } from "../booth/stages/FilmPicker.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import { StrengthPicker } from "../booth/stages/StrengthPicker.tsx";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";

interface SoloDecorateProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly strip: Rendered;
}

export function SoloDecorate({ snapshot, session, strip }: SoloDecorateProps) {
  const { look } = snapshot;
  const hasFilms = useIsOn("films");
  const [first] = snapshot.photos;
  const sample = useMemo<StripRow | null>(
    () => (first ? { kind: "full", photo: first } : null),
    [first],
  );
  return (
    <DecorateStage
      title="Choose a frame"
      strip={strip}
      ratio={printRatio(look.frame, snapshot.photos.length)}
      stripAlt={`Your strip in the ${frameDetails[look.frame].name} frame`}
      onBack={session.backToReview}
      sections={[
        {
          name: "Paper",
          content: (
            <FramePicker value={look.frame} onChange={(frame) => session.setLook({ frame })} />
          ),
        },
        ...(hasFilms && sample
          ? [
              {
                name: "Film",
                content: (
                  <>
                    <FilmPicker
                      value={look.film}
                      sample={sample}
                      onChange={(film) => session.setLook({ film })}
                    />
                    {look.film !== "original" && (
                      <StrengthPicker
                        value={look.strength}
                        onChange={(strength) => session.setLook({ strength })}
                      />
                    )}
                  </>
                ),
              },
            ]
          : []),
        {
          name: "Details",
          content: (
            <>
              <CityField
                label="City"
                hint="Optional. Printed at the bottom of the strip."
                value={look.city}
                onChange={(city) => session.setLook({ city })}
              />
              <SwitchRow
                label="Show the date"
                checked={look.showDate}
                onChange={(showDate) => session.setLook({ showDate })}
              />
            </>
          ),
        },
      ]}
      action={
        <Button disabled={strip.status !== "ready"} onClick={session.finish}>
          Print the strip
        </Button>
      }
    />
  );
}
