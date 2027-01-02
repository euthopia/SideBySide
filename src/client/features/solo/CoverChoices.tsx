import { useState } from "react";
import type { SoloSnapshot } from "../../booth/contracts.ts";
import { SelectField, TextField } from "../../ui/index.ts";
import type { CoverChoice } from "../booth/hooks/useStripPrints.ts";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import styles from "./CoverChoices.module.css";

const TITLES: readonly string[] = [
  "Four sides of me",
  "Main character",
  "Weekend edition",
  "Birthday issue",
  "My twenties",
  "Graduation day",
  "Summer archive",
  "Recently, me",
];
const OWN = "own";
const LONGEST_TITLE = 24;

/** A title that fits before anybody has chosen one. */
export function firstTitle({ mood, group }: Pick<SoloSnapshot, "mood" | "group">): string {
  if (group) return "Weekend edition";
  return mood === "four-sides" ? "Four sides of me" : "Main character";
}

interface CoverChoicesProps {
  readonly cover: CoverChoice;
  readonly photos: number;
  readonly onChange: (change: Partial<CoverChoice>) => void;
}

/** What the magazine is called, and which photo is on the front. */
export function CoverChoices({ cover, photos, onChange }: CoverChoicesProps) {
  const [choice, setChoice] = useState(TITLES.includes(cover.title) ? cover.title : OWN);
  const [own, setOwn] = useState(choice === OWN ? cover.title : "");
  return (
    <div className={styles.choices}>
      <SelectField
        label="Title"
        options={[
          ...TITLES.map((title) => ({ value: title, label: title })),
          { value: OWN, label: "Write my own" },
        ]}
        value={choice}
        onChange={(next) => {
          setChoice(next);
          if (next !== OWN) onChange({ title: next });
        }}
      />
      {choice === OWN && (
        <TextField
          label="Your title"
          hint="It goes on the cover when you leave the box."
          value={own}
          maxLength={LONGEST_TITLE}
          onChange={(event) => setOwn(event.currentTarget.value)}
          onBlur={() => own.trim() && onChange({ title: own.trim() })}
        />
      )}
      <ChoiceRow
        legend="Photo on the front"
        options={Array.from({ length: photos }, (_, index) => ({
          value: index,
          label: index + 1,
        }))}
        value={cover.front}
        onChange={(front) => onChange({ front })}
      />
    </div>
  );
}
