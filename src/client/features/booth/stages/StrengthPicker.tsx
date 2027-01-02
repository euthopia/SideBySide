import type { FilmStrength } from "@shared/booth/vocabulary.ts";
import { ChoiceRow } from "./ChoiceRow.tsx";

const STRENGTHS: readonly { readonly value: FilmStrength; readonly label: string }[] = [
  { value: "light", label: "A little" },
  { value: "medium", label: "More" },
  { value: "full", label: "All of it" },
];

interface StrengthPickerProps {
  readonly value: FilmStrength;
  readonly onChange: (strength: FilmStrength) => void;
}

/** How much of the film to use. */
export function StrengthPicker({ value, onChange }: StrengthPickerProps) {
  return (
    <ChoiceRow
      legend="How much film"
      legendHidden
      options={STRENGTHS}
      value={value}
      onChange={onChange}
    />
  );
}
