import {
  COUNTDOWN_SECONDS,
  type CountdownSeconds,
  type PhotoShape,
} from "@shared/booth/vocabulary.ts";
import {
  PersonStanding,
  RectangleHorizontal,
  RectangleVertical,
  RefreshCw,
  ScanFace,
  SmilePlus,
} from "lucide-react";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import type { TouchUp } from "../hooks/useBoothPreferences.ts";
import { Tool } from "./Dock.tsx";

const ICON = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

interface AnotherPoseProps {
  /** What the booth is asking for. */
  readonly kind?: "Pose" | "Dare";
  readonly onSkip: () => void;
}

export function AnotherPose({ kind = "Pose", onSkip }: AnotherPoseProps) {
  return (
    <Tool
      icon={<RefreshCw {...ICON} />}
      label={kind}
      name={`Another ${kind.toLowerCase()}`}
      onClick={onSkip}
    />
  );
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
  off: { label: "Retouch", name: "Retouch", next: "soft" },
  soft: { label: "Soft", name: "Touch-up: soft", next: "more" },
  more: { label: "More", name: "Touch-up: more", next: "off" },
};

interface ForBooth {
  readonly booth: BoothEquipment;
}

/** Shows or hides the outline to step into. */
export function GuideTool({ booth: { preferences, changePreferences } }: ForBooth) {
  return (
    <Tool
      icon={<PersonStanding {...ICON} />}
      label="Guide"
      name="Guide, an outline to step into"
      on={preferences.guide}
      onClick={() => changePreferences({ guide: !preferences.guide })}
    />
  );
}

/** Smoother skin. Each press takes it one step further. */
export function TouchUpTool({ booth: { preferences, offers, changePreferences } }: ForBooth) {
  if (!offers.touchUp) return null;
  const { label, name, next } = TOUCH_UPS[preferences.touchUp];
  return (
    <Tool
      icon={<SmilePlus {...ICON} />}
      label={label}
      name={name}
      on={preferences.touchUp !== "off"}
      onClick={() => changePreferences({ touchUp: next })}
    />
  );
}

/** Advice from this phone's own camera. */
export function CoachTool({ booth: { preferences, offers, changePreferences } }: ForBooth) {
  if (!offers.coach) return null;
  return (
    <Tool
      icon={<ScanFace {...ICON} />}
      label="Coach"
      name="Coach me"
      on={preferences.coach}
      onClick={() => changePreferences({ coach: !preferences.coach })}
    />
  );
}

interface ShapeToolProps {
  readonly shape: PhotoShape;
  readonly onChange: (shape: PhotoShape) => void;
}

/** Turns the photos, and with them the strip. */
export function ShapeTool({ shape, onChange }: ShapeToolProps) {
  const isPortrait = shape === "portrait";
  const Icon = isPortrait ? RectangleVertical : RectangleHorizontal;
  return (
    <Tool
      icon={<Icon {...ICON} />}
      label={isPortrait ? "Portrait" : "Landscape"}
      name={isPortrait ? "Portrait photos" : "Landscape photos"}
      onClick={() => onChange(isPortrait ? "landscape" : "portrait")}
    />
  );
}
