import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, InlineNotice, ScreenTitle } from "../../../ui/index.ts";
import { type SaveAttempt, saveFiles } from "../deliver-files.ts";
import { useRendered } from "../hooks/useRendered.ts";
import { KeepStage } from "../stages/KeepStage.tsx";
import { SaveResult } from "../stages/SaveChoices.tsx";
import { ShareOnceAgreed } from "../stages/ShareOnceAgreed.tsx";
import styles from "./halves.module.css";

export interface CardKeepsakeProps {
  /** What the other person said about sharing. */
  readonly partnerAgrees: boolean;
  readonly title: string;
  readonly alt: string;
  /** Without its ending. */
  readonly fileName: string;
  /** What happens to the copy we hold. */
  readonly note: string;
  readonly onSaved?: (() => void) | undefined;
  readonly onLeave: () => void;
}

/** A single picture this phone has put together, to look at, save or share. */
export function CardKeepsake({
  draw,
  partnerAgrees,
  title,
  alt,
  fileName,
  note,
  onSaved,
  onLeave,
}: CardKeepsakeProps & { readonly draw: () => Promise<Blob> }) {
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);
  const card = useRendered(draw);
  const files = useMemo(
    () => (card.blob ? [new File([card.blob], `${fileName}.jpg`, { type: "image/jpeg" })] : []),
    [card.blob, fileName],
  );
  const save = async () => {
    const result = await saveFiles(files);
    setAttempt(result);
    if (result === "menu" || result === "download") onSaved?.();
  };

  return (
    <KeepStage
      onLeave={onLeave}
      print={card.url && <img className={styles.card} src={card.url} alt={alt} />}
    >
      <ScreenTitle title={title} className={styles.title} />
      {card.status === "failed" ? (
        <InlineNotice tone="problem">
          That didn’t come together. Your photos are safe.{" "}
          <Button variant="quiet" onClick={card.retry}>
            Try again
          </Button>
        </InlineNotice>
      ) : (
        <Button
          busy={files.length === 0}
          icon={<Download size={20} strokeWidth={1.5} aria-hidden />}
          onClick={() => void save()}
        >
          Save picture
        </Button>
      )}
      <SaveResult attempt={attempt} />
      <p>{note}</p>
      <ShareOnceAgreed files={files} partnerAgrees={partnerAgrees} />
    </KeepStage>
  );
}
