import { TextField } from "../../../ui/index.ts";

/** Sent along with the picture, and only ever a suggestion. */
export const DEFAULT_CAPTION = "Two cities, one strip. https://sidebyside.cognitivexr.app";
export const DEFAULT_SOLO_CAPTION = "From our photobooth. https://sidebyside.cognitivexr.app";

interface CaptionFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function CaptionField({ value, onChange }: CaptionFieldProps) {
  return (
    <TextField
      label="Caption"
      hint="Some apps leave it out."
      value={value}
      maxLength={200}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}
