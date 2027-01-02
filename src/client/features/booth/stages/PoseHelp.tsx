import { COUNTDOWN_SECONDS, type CountdownSeconds } from "@shared/booth/vocabulary.ts";
import { RefreshCw, ScanFace, SmilePlus } from "lucide-react";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import type { TouchUp } from "../hooks/useBoothPreferences.ts";
import { Tool } from "./Dock.tsx";

const ICON = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

export function AnotherPose({ onSkip }: { readonly onSkip: () => void }) {
  return <Tool icon={<RefreshCw {...ICON} />} label="Pose" name="Another pose" onClick={onSkip} />;
}

interface TimerProps {
  readonly seconds: CountdownSeconds;
  readonly onChange: (seconds: CountdownSeconds) => void;
}

/** Each press waits a little longer, then starts over at the shortest. */
export function Timer({ seconds, onChange }: TimerProps) {
  const next =
    COUNTDOWN_SECONDS[(COUNTDOWN_SECONDS.indexOf(seconds) + 1) % COUNTDOWN_SECONDS.length] ??
    COUNTDOWN_SECONDS[0];
  return (
    <Tool
      icon={seconds}
      label="Timer"
      name={`Timer, ${seconds} seconds`}
      onClick={() => onChange(next)}
    />
  );
}

const TOUCH_UPS: Readonly<Record<TouchUp, { label: string; name: string; next: TouchUp }>> = {
  off: { label: "Touch up", name: "Touch up", next: "soft" },
  soft: { label: "Soft", name: "Touch-up: soft", next: "more" },
  more: { label: "More", name: "Touch-up: more", next: "off" },
};

interface PoseHelpProps {
  readonly booth: BoothEquipment;
  /** The coach follows one person, so a group does without it. */
  readonly canCoach?: boolean;
}

/** The coach, and the touch-up, which each press takes one step further. */
export function PoseHelp({ booth, canCoach = true }: PoseHelpProps) {
  const { preferences, offers, changePreferences } = booth;
  const { coach, touchUp } = preferences;
  const { label, name, next } = TOUCH_UPS[touchUp];
  return (
    <>
      {canCoach && offers.coach && (
        <Tool
          icon={<ScanFace {...ICON} />}
          label="Coach"
          name="Coach me"
          on={coach}
          onClick={() => changePreferences({ coach: !coach })}
        />
      )}
      {offers.touchUp && (
        <Tool
          icon={<SmilePlus {...ICON} />}
          label={label}
          name={name}
          on={touchUp !== "off"}
          onClick={() => changePreferences({ touchUp: next })}
        />
      )}
    </>
  );
}
