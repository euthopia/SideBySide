import { MOODS, type Mood } from "@shared/booth/vocabulary.ts";
import { ChevronDown } from "lucide-react";
import styles from "./MoodField.module.css";

export const MOOD_NAMES: Readonly<Record<Mood, string>> = {
  sweet: "Sweet",
  chaotic: "Chaotic",
  cool: "Cool",
  nostalgic: "Nostalgic",
  surprise: "Surprise me",
};

interface MoodFieldProps {
  readonly mood: Mood;
  readonly onChange: (mood: Mood) => void;
}

/** Which kind of poses the booth suggests. It sits with the other settings. */
export function MoodField({ mood, onChange }: MoodFieldProps) {
  return (
    <label className={styles.mood}>
      <span>Mood of the poses</span>
      <span className={styles.choice}>
        <select
          value={mood}
          onChange={(event) => {
            const chosen = MOODS.find((option) => option === event.currentTarget.value);
            if (chosen) onChange(chosen);
          }}
        >
          {MOODS.map((option) => (
            <option key={option} value={option}>
              {MOOD_NAMES[option]}
            </option>
          ))}
        </select>
        <ChevronDown size={16} strokeWidth={1.5} aria-hidden />
      </span>
    </label>
  );
}
