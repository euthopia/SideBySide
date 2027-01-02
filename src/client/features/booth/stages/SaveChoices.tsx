import { Download } from "lucide-react";
import { Button, InlineNotice } from "../../../ui/index.ts";
import type { SaveAttempt } from "../deliver-files.ts";
import type { Keepsake, PrintFormat } from "../hooks/useKeepsake.ts";
import { ChoiceRow } from "./ChoiceRow.tsx";
import styles from "./SaveChoices.module.css";

const FORMATS: readonly { readonly value: PrintFormat; readonly label: string }[] = [
  { value: "strip", label: "One strip" },
  { value: "sheet", label: "Two strips" },
  { value: "square", label: "Square" },
];

const SAVE_LABELS: Readonly<Record<PrintFormat, string>> = {
  strip: "Save strip",
  sheet: "Save two strips",
  square: "Save square",
};

/** Saving is always private and never waits for anyone. */
interface SaveChoicesProps {
  readonly keepsake: Keepsake;
  /** Six photos come one way only, two by three. */
  readonly hasShapes?: boolean;
}

export function SaveChoices({ keepsake, hasShapes = true }: SaveChoicesProps) {
  const { format, picture, files, attempt } = keepsake;
  return (
    <div className={styles.save}>
      {hasShapes && (
        <ChoiceRow
          legend="How to keep it"
          legendHidden
          options={FORMATS}
          value={format}
          onChange={keepsake.choose}
        />
      )}
      {picture.status === "failed" ? (
        <InlineNotice tone="problem">
          That didn’t come together. Your photos are safe.{" "}
          <Button variant="quiet" onClick={picture.retry}>
            Try again
          </Button>
        </InlineNotice>
      ) : (
        <Button
          icon={<Download size={20} strokeWidth={1.5} aria-hidden />}
          busy={files.length === 0}
          onClick={() => void keepsake.save(files)}
        >
          {SAVE_LABELS[format]}
        </Button>
      )}
      <SaveResult attempt={attempt} />
    </div>
  );
}

const RESULTS: Readonly<Record<SaveAttempt, string | null>> = {
  menu: "If you chose Save Image, it’s in your photos. You can save again any time.",
  download: "Sent to your downloads. You can save again any time.",
  cancelled: null,
  failed: "This browser wouldn’t save it. Press and hold the picture, then choose Save Image.",
};

export function SaveResult({ attempt }: { readonly attempt: SaveAttempt | null }) {
  return (
    <p role="status" className={styles.result}>
      {attempt && RESULTS[attempt]}
    </p>
  );
}
