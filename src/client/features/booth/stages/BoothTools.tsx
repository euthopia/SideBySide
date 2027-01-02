import { SlidersHorizontal, SwitchCamera, Volume2, VolumeX } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Dialog, IconButton } from "../../../ui/index.ts";
import type { BoothEquipment } from "../hooks/useBoothEquipment.ts";
import { SwitchRow } from "./SwitchRow.tsx";

interface BoothToolsProps {
  readonly booth: BoothEquipment;
  readonly onSwitchCamera?: (() => void) | undefined;
  /** More at the end of the settings. */
  readonly children?: ReactNode;
}

/** The camera switch and the comfort settings, kept at the edge of the screen. */
export function BoothTools({ booth, onSwitchCamera, children }: BoothToolsProps) {
  const [open, setOpen] = useState(false);
  const { preferences, offers, changePreferences } = booth;

  return (
    <>
      {onSwitchCamera && (
        <IconButton
          label={booth.camera.facing === "front" ? "Use the rear camera" : "Use the front camera"}
          icon={<SwitchCamera size={20} strokeWidth={1.5} aria-hidden />}
          onClick={onSwitchCamera}
        />
      )}
      <IconButton
        label="Booth settings"
        icon={<SlidersHorizontal size={20} strokeWidth={1.5} aria-hidden />}
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} title="Booth settings" onClose={() => setOpen(false)}>
        <SwitchRow
          label="Screen flash"
          hint="Turns the screen white as the photo is taken. Off shows a red border instead."
          checked={preferences.flash}
          onChange={(flash) => changePreferences({ flash })}
        />
        <SwitchRow
          label="Guides"
          hint="Eye-level marks, and the outline for poses that meet in the middle."
          checked={preferences.guide}
          onChange={(guide) => changePreferences({ guide })}
        />
        {offers.coach && (
          <SwitchRow
            label="Pose coach"
            hint="Watches your own camera and says how to line up. It runs on this phone and nothing is kept."
            checked={preferences.coach}
            onChange={(coach) => changePreferences({ coach })}
          />
        )}
        <SwitchRow
          label="Spoken count"
          hint="Reads each pose and number aloud, for when you step back from the phone."
          checked={preferences.voice}
          onChange={(voice) => changePreferences({ voice })}
        />
        <SwitchRow
          label="Sound"
          hint="A quiet tick, the shutter and the printer."
          checked={preferences.sound}
          onChange={(sound) => changePreferences({ sound })}
        />
        {children}
      </Dialog>
    </>
  );
}

/** Just the mute, for when the camera is off and only the printer makes a noise. */
export function SoundToggle({ booth }: { readonly booth: BoothEquipment }) {
  const { sound } = booth.preferences;
  const Icon = sound ? Volume2 : VolumeX;
  return (
    <IconButton
      label={sound ? "Turn sound off" : "Turn sound on"}
      icon={<Icon size={20} strokeWidth={1.5} aria-hidden />}
      onClick={() => booth.changePreferences({ sound: !sound })}
    />
  );
}
