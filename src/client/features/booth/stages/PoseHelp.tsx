import { ScanFace, SmilePlus } from "lucide-react";
import { canTouchUp } from "../../../camera/index.ts";
import { Button } from "../../../ui/index.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import type { TouchUp } from "../hooks/useBoothPreferences.ts";

const TOUCH_UP_LABELS: Readonly<Record<TouchUp, string>> = {
  off: "Touch up",
  soft: "Touch-up: soft",
  more: "Touch-up: more",
};
const NEXT: Readonly<Record<TouchUp, TouchUp>> = { off: "soft", soft: "more", more: "off" };

interface PoseHelpProps {
  readonly booth: BoothEquipment;
  /** The coach follows one person, so a group does without it. */
  readonly canCoach?: boolean;
}

/** The coach, offered until it is on, and the touch-up, which each tap takes one step further. */
export function PoseHelp({ booth, canCoach = true }: PoseHelpProps) {
  const { preferences, changePreferences } = booth;
  const { coach, touchUp } = preferences;
  return (
    <>
      {canCoach && !coach && (
        <Button
          variant="quiet"
          icon={<ScanFace size={16} strokeWidth={1.5} aria-hidden />}
          onClick={() => changePreferences({ coach: true })}
        >
          Coach me
        </Button>
      )}
      {canTouchUp() && (
        <Button
          variant="quiet"
          icon={<SmilePlus size={16} strokeWidth={1.5} aria-hidden />}
          onClick={() => changePreferences({ touchUp: NEXT[touchUp] })}
        >
          {TOUCH_UP_LABELS[touchUp]}
        </Button>
      )}
    </>
  );
}
