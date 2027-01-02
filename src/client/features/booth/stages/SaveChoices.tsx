import { Download } from "lucide-react";
import type { ReactNode } from "react";
import { Button, InlineNotice } from "../../../ui/index.ts";
import type { SaveAttempt } from "../deliver-files.ts";
import type { Keepsake, PrintFormat } from "../hooks/useKeepsake.ts";
import { FormatPicker } from "./FormatPicker.tsx";
import styles from "./SaveChoices.module.css";

const WORDS: Readonly<Record<PrintFormat, { readonly save: string; readonly making: string }>> = {
  strip: { save: "Save strip", making: "Save strip" },
  sheet: { save: "Save two strips", making: "Making two strips" },
  square: { save: "Save square", making: "Making the square" },
  cover: { save: "Save cover", making: "Making the cover" },
  postcard: { save: "Save postcard", making: "Making the postcard" },
  gif: { save: "Save GIF", making: "Making the GIF" },
  reveal: { save: "Save video", making: "Making the video" },
};

interface SaveChoicesProps {
  readonly keepsake: Keepsake;
  readonly formats: readonly PrintFormat[];
  /** Choices that go with the format on show. */
  readonly children?: ReactNode;
}

/** Saving is always private and never waits for anyone. */
export function SaveChoices({ keepsake, formats, children }: SaveChoicesProps) {
  const { format, picture, files, attempt } = keepsake;
  const isMaking = files.length === 0;
  return (
    <div className={styles.save}>
      {formats.length > 1 && (
        <FormatPicker formats={formats} value={format} onChange={keepsake.choose} />
      )}
      {children}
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
          busy={isMaking}
          onClick={() => void keepsake.save()}
        >
          {isMaking ? WORDS[format].making : WORDS[format].save}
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
