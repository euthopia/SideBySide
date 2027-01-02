import { MOODS, type Mood } from "@shared/booth/vocabulary.ts";
import { SelectField } from "../../../ui/index.ts";

export const MOOD_NAMES: Readonly<Record<Mood, string>> = {
  sweet: "Sweet",
  chaotic: "Chaotic",
  cool: "Cool",
  nostalgic: "Nostalgic",
  surprise: "Surprise me",
};

interface MoodFieldProps<T extends string> {
  readonly mood: T | Mood;
  /** More to choose from, in a booth that has more. */
  readonly extra?: Readonly<Record<T, string>>;
  readonly onChange: (mood: T | Mood) => void;
}

/** Which kind of poses the booth suggests. It sits with the other settings. */
export function MoodField<T extends string = never>({ mood, extra, onChange }: MoodFieldProps<T>) {
  const names = { ...extra, ...MOOD_NAMES } as Readonly<Record<T | Mood, string>>;
  const extras = Object.keys(extra ?? {}) as T[];
  return (
    <SelectField
      label="Mood of the poses"
      options={[...extras, ...MOODS].map((value) => ({ value, label: names[value] }))}
      value={mood}
      onChange={onChange}
    />
  );
}
