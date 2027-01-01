import type { SoloSession, SoloSnapshot } from "../../booth/contracts.ts";
import { frameDetails } from "../../strip/index.ts";
import { Button } from "../../ui/index.ts";
import type { Rendered } from "../booth/hooks/useRendered.ts";
import { CityField } from "../booth/stages/CityField.tsx";
import { DecorateStage } from "../booth/stages/DecorateStage.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";

interface SoloDecorateProps {
  readonly snapshot: SoloSnapshot;
  readonly session: SoloSession;
  readonly strip: Rendered;
}

export function SoloDecorate({ snapshot, session, strip }: SoloDecorateProps) {
  const { look } = snapshot;
  return (
    <DecorateStage
      title="Choose a frame"
      strip={strip}
      stripAlt={`Your strip in the ${frameDetails[look.frame].name} frame`}
      onBack={session.backToReview}
      frames={<FramePicker value={look.frame} onChange={(frame) => session.setLook({ frame })} />}
      details={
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
      }
      action={
        <Button disabled={strip.status !== "ready"} onClick={session.finish}>
          Print the strip
        </Button>
      }
    />
  );
}
