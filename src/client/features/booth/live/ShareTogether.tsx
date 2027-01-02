import type { Seat, ShareMedium } from "@shared/booth/vocabulary.ts";
import type { ShareAgreement } from "@shared/room/state.ts";
import { Share } from "lucide-react";
import { useState } from "react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { Button } from "../../../ui/index.ts";
import { canShareFiles, shareFiles } from "../deliver-files.ts";
import { CaptionField, DEFAULT_CAPTION } from "../stages/CaptionField.tsx";
import styles from "../stages/ShareTogether.module.css";

interface ShareTogetherProps {
  readonly medium: ShareMedium;
  readonly agreement: ShareAgreement;
  readonly seat: Seat;
  readonly partnerName: string;
  readonly files: readonly File[];
  /** Questions and answers need both people connected. */
  readonly canAsk: boolean;
  readonly send: LiveSession["send"];
  readonly onShared: () => void;
}

const THING: Readonly<Record<ShareMedium, string>> = {
  strip: "the strip",
  gif: "the GIF",
  reveal: "the video",
};

/** Posting needs a yes from both people, for each way of keeping the strip separately. */
export function ShareTogether(props: ShareTogetherProps) {
  const { medium, agreement, seat, partnerName, canAsk, send } = props;
  const thing = THING[medium];
  const ask = () => send({ type: "request-sharing", medium });

  switch (agreement.status) {
    case "private":
      return (
        <div className={styles.share}>
          <Button variant="secondary" disabled={!canAsk} onClick={ask}>
            Ask to share {thing}
          </Button>
          <p>
            {canAsk ? `${partnerName} has to say yes first.` : `${partnerName} isn’t here to ask.`}
          </p>
        </div>
      );
    case "requested":
      return agreement.by === seat ? (
        <div className={styles.share}>
          <p role="status">
            You asked to share {thing}. Waiting for {partnerName}.
          </p>
          <JustForUs {...props} />
        </div>
      ) : (
        <Answer {...props} />
      );
    case "approved":
      return (
        <div className={styles.share}>
          <p role="status">You both said yes to sharing {thing}.</p>
          <ApprovedShare {...props} />
          <JustForUs {...props} />
        </div>
      );
    case "declined":
      return agreement.by === seat ? (
        <div className={styles.share}>
          <p role="status">You’re keeping {thing} between you two.</p>
          <Button variant="quiet" disabled={!canAsk} onClick={ask}>
            Ask to share it after all
          </Button>
        </div>
      ) : (
        <p role="status" className={styles.share}>
          {partnerName} is keeping {thing} between you two. You can each still save it.
        </p>
      );
  }
}

function JustForUs({ canAsk, send }: ShareTogetherProps) {
  return (
    <Button variant="quiet" disabled={!canAsk} onClick={() => send({ type: "keep-private" })}>
      Just for us
    </Button>
  );
}

function Answer({ medium, partnerName, canAsk, send }: ShareTogetherProps) {
  const answer = (approve: boolean) => send({ type: "answer-sharing", medium, approve });
  return (
    <div className={styles.share}>
      <p role="status">
        {partnerName} would like to share {THING[medium]}. Is that all right with you?
      </p>
      <div className={styles.answers}>
        <Button variant="secondary" disabled={!canAsk} onClick={() => answer(true)}>
          Yes
        </Button>
        <Button variant="secondary" disabled={!canAsk} onClick={() => answer(false)}>
          No
        </Button>
      </div>
    </div>
  );
}

function ApprovedShare({ medium, files, onShared }: ShareTogetherProps) {
  const [failed, setFailed] = useState(false);
  const [caption, setCaption] = useState(DEFAULT_CAPTION);
  if (files.length > 0 && (failed || !canShareFiles(files))) {
    return <p>This browser can’t open a share menu. Save it, then post it from your photos.</p>;
  }
  const share = async () => {
    const result = await shareFiles(files, caption);
    if (result === "opened") onShared();
    setFailed(result === "failed");
  };
  return (
    <>
      <CaptionField value={caption} onChange={setCaption} />
      <Button
        variant="secondary"
        busy={files.length === 0}
        icon={<Share size={20} strokeWidth={1.5} aria-hidden />}
        onClick={() => void share()}
      >
        Share {THING[medium]}
      </Button>
    </>
  );
}
