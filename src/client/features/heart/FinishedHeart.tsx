import { Download, Share } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { createStripRenderer } from "../../strip/index.ts";
import { Button, InlineNotice, ScreenTitle } from "../../ui/index.ts";
import { canShareFiles, type SaveAttempt, saveFiles, shareFiles } from "../booth/deliver-files.ts";
import { useRendered } from "../booth/hooks/useRendered.ts";
import { formatPrintDate } from "../booth/print-date.ts";
import { CaptionField, DEFAULT_CAPTION } from "../booth/stages/CaptionField.tsx";
import { KeepStage } from "../booth/stages/KeepStage.tsx";
import { SaveResult } from "../booth/stages/SaveChoices.tsx";
import styles from "./heart.module.css";

interface FinishedHeartProps {
  readonly left: Blob;
  readonly right: Blob;
  /** What the other person said about sharing. Tapping Share is this person's own yes. */
  readonly partnerAgrees: boolean;
  /** What happens to the copy we hold. */
  readonly keepingNote: string;
  readonly onSaved?: () => void;
}

/** Both halves on one card, joined on this phone. */
export function FinishedHeart(props: FinishedHeartProps) {
  const { left, right, partnerAgrees, keepingNote, onSaved } = props;
  const [, navigate] = useLocation();
  const [renderer] = useState(createStripRenderer);
  const [date] = useState(() => formatPrintDate(new Date()));
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);

  const draw = useCallback(
    () =>
      renderer.card({
        frame: "ivory-classic",
        rows: [{ kind: "split", left, right }],
        date,
        places: [],
        distance: null,
        firstStrip: false,
      }),
    [renderer, left, right, date],
  );
  const card = useRendered(draw);
  const files = useMemo(
    () => (card.blob ? [new File([card.blob], "finished-heart.jpg", { type: "image/jpeg" })] : []),
    [card.blob],
  );
  const save = async () => {
    const result = await saveFiles(files);
    setAttempt(result);
    if (result === "menu" || result === "download") onSaved?.();
  };

  return (
    <KeepStage
      onLeave={() => navigate("/")}
      print={
        card.url && (
          <img className={styles.card} src={card.url} alt="Your two halves, making one heart" />
        )
      }
    >
      <ScreenTitle title="One heart, finished" className={styles.title} />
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
      <p>{keepingNote}</p>
      {partnerAgrees ? (
        <ShareCard files={files} />
      ) : (
        <p>They’d rather keep this between you two. You can each still save it.</p>
      )}
    </KeepStage>
  );
}

function ShareCard({ files }: { readonly files: readonly File[] }) {
  const [caption, setCaption] = useState(DEFAULT_CAPTION);
  const [failed, setFailed] = useState(false);
  if (files.length > 0 && (failed || !canShareFiles(files))) {
    return <p>They’re happy for you to share it. Save it, then post it from your photos.</p>;
  }
  const share = async () => setFailed((await shareFiles(files, caption)) === "failed");
  return (
    <div className={styles.section}>
      <p>They’re happy for you to share it.</p>
      <CaptionField value={caption} onChange={setCaption} />
      <Button
        variant="secondary"
        busy={files.length === 0}
        icon={<Share size={20} strokeWidth={1.5} aria-hidden />}
        onClick={() => void share()}
      >
        Share it
      </Button>
    </div>
  );
}
