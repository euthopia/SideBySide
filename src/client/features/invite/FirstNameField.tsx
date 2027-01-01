import { MAX_NAME_LENGTH } from "@shared/room/protocol.ts";
import { TextField } from "../../ui/index.ts";

interface FirstNameFieldProps {
  readonly value: string;
  readonly hint: string;
  readonly missing: boolean;
  readonly onChange: (name: string) => void;
}

export function FirstNameField({ value, hint, missing, onChange }: FirstNameFieldProps) {
  return (
    <TextField
      label="Your first name"
      hint={hint}
      error={missing && !value.trim() ? "Write your first name to continue." : undefined}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
      maxLength={MAX_NAME_LENGTH}
      autoComplete="given-name"
      autoCapitalize="words"
      enterKeyHint="done"
      spellCheck={false}
    />
  );
}
