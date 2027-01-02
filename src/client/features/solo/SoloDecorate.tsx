import { useMemo } from "react";
import type { SoloSession, SoloSnapshot, StripRow } from "../../booth/contracts.ts";
import { frameDetails, printRatio } from "../../strip/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button } from "../../ui/index.ts";
import type { Rendered } from "../booth/hooks/useRendered.ts";
import { CityField } from "../booth/stages/CityField.tsx";
import { DecorateStage } from "../booth/stages/DecorateStage.tsx";
import { FilmSection } from "../booth/stages/FilmSection.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";

interface SoloDecorateProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly strip: Rendered;
  /** An occasion has its own words under the photos, so there are none to choose. */
  readonly hasCaption?: boolean;
}

export function SoloDecorate({ snapshot, session, strip, hasCaption = false }: SoloDecorateProps) {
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
      ratio={printRatio(look.frame, snapshot.photos.length, snapshot.shape)}
      stripAlt={`Your strip in the ${frameDetails[look.frame].name} frame`}
      onBack={session.backToReview}
      sections={[
        {
          name: "Paper",
          content: (
            <FramePicker
              value={look.frame}
              onChange={(frame) => session.setLook({ frame })}
              isForOne
            />
          ),
        },
        ...(hasFilms && sample
          ? [
              {
                name: "Film",
                content: (
                  <FilmSection
                    look={look}
                    sample={sample}
                    onFilm={(film) => session.setLook({ film })}
                    onStrength={(strength) => session.setLook({ strength })}
                  />
                ),
              },
            ]
          : []),
        ...(hasCaption
          ? []
          : [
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
            ]),
      ]}
      action={
        <Button disabled={strip.status === "failed"} onClick={session.finish}>
          Print the strip
        </Button>
      }
    />
  );
}
