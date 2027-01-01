import {
  COUNTDOWN_SECONDS,
  type CountdownSeconds,
  MOODS,
  type Mood,
} from "@shared/booth/vocabulary.ts";
import { ChevronDown } from "lucide-react";
import { ChoiceRow } from "./ChoiceRow.tsx";
import styles from "./ShootingSettings.module.css";

const MOOD_NAMES: Readonly<Record<Mood, string>> = {
  sweet: "Sweet",
  chaotic: "Chaotic",
  cool: "Cool",
  nostalgic: "Nostalgic",
  surprise: "Surprise me",
};

interface ShootingSettingsProps {
  readonly countdown: CountdownSeconds;
  readonly mood: Mood;
  /** Left out for someone who can see the settings but not change them. */
  readonly onCountdown?: (seconds: CountdownSeconds) => void;
  readonly onMood?: (mood: Mood) => void;
}

export function ShootingSettings({ countdown, mood, onCountdown, onMood }: ShootingSettingsProps) {
  if (!onCountdown || !onMood) {
    return (
      <p className={styles.readOnly}>
        {MOOD_NAMES[mood]} poses, {countdown} seconds for each photo
      </p>
    );
  }
  return (
    <div className={styles.settings}>
      <label className={styles.mood}>
        <span className="visually-hidden">Mood of the poses</span>
        <select
          value={mood}
          onChange={(event) => {
            const chosen = MOODS.find((option) => option === event.currentTarget.value);
            if (chosen) onMood(chosen);
          }}
        >
          {MOODS.map((option) => (
            <option key={option} value={option}>
              {MOOD_NAMES[option]}
            </option>
          ))}
        </select>
        <ChevronDown size={16} strokeWidth={1.5} aria-hidden />
      </label>
      <ChoiceRow
        legend="Seconds before each photo"
        legendHidden
        options={COUNTDOWN_SECONDS.map((seconds) => ({ value: seconds, label: `${seconds}s` }))}
        value={countdown}
        onChange={onCountdown}
      />
    </div>
  );
}
