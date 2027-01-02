import type { Pace } from "@shared/booth/vocabulary.ts";
import { ChoiceRow } from "./ChoiceRow.tsx";

const NAMES: readonly { readonly value: Pace; readonly label: string }[] = [
  { value: "step", label: "One by one" },
  { value: "auto", label: "Auto" },
];

interface PaceFieldProps {
  readonly pace: Pace;
  readonly onChange: (pace: Pace) => void;
}

/** Whether the booth stops after each photo or goes on by itself. */
export function PaceField({ pace, onChange }: PaceFieldProps) {
  return (
    <ChoiceRow
      legend="After each photo"
      legendHidden
      options={NAMES}
      value={pace}
      onChange={onChange}
    />
  );
}
