import { Share } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../ui/index.ts";
import { canShareFiles, shareFiles } from "../deliver-files.ts";
import { CaptionField, DEFAULT_CAPTION } from "./CaptionField.tsx";
import styles from "./ShareTogether.module.css";

interface ShareOnceAgreedProps {
  readonly files: readonly File[];
  /** The other person's answer, given with their half. Tapping Share is this person's own yes. */
  readonly partnerAgrees: boolean;
}

/** Sharing for pictures made in turns, where nobody is there to ask. */
export function ShareOnceAgreed({ files, partnerAgrees }: ShareOnceAgreedProps) {
  const [caption, setCaption] = useState(DEFAULT_CAPTION);
  const [failed, setFailed] = useState(false);

  if (!partnerAgrees) {
    return <p>They’d rather keep this between you two. You can each still save it.</p>;
  }
  if (files.length > 0 && (failed || !canShareFiles(files))) {
    return <p>They’re happy for you to share it. Save it, then post it from your photos.</p>;
  }
  const share = async () => setFailed((await shareFiles(files, caption)) === "failed");
  return (
    <div className={styles.share}>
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
