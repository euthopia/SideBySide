import type { Seat } from "@shared/booth/vocabulary.ts";
import { type ReactNode, useState } from "react";
import { useSubmission } from "../../../app/hooks/index.ts";
import { Button, InlineNotice, ScreenTitle } from "../../../ui/index.ts";
import { SeatedFrame } from "../live/LiveFrame.tsx";
import { BoothLayout } from "../stages/BoothLayout.tsx";
import { SwitchRow } from "../stages/SwitchRow.tsx";
import styles from "./halves.module.css";
import { StillHalf } from "./StillHalf.tsx";

interface CheckHalfProps {
  readonly seat: Seat;
  readonly photo: Blob;
  readonly other: ReactNode;
  readonly title: string;
  /** Who will be able to see it, and for how long it is held. */
  readonly explanation: string;
  readonly sendLabel: string;
  /** The answer about sharing to begin with. */
  readonly mayShareAtFirst?: boolean;
  readonly onSend: (mayShare: boolean) => Promise<void>;
  readonly onRetake: () => void;
  readonly onLeave: () => void;
}

/** The last look before a half leaves this phone. */
export function CheckHalf(props: CheckHalfProps) {
  const {
    seat,
    photo,
    other,
    title,
    explanation,
    sendLabel,
    onSend,
    onRetake,
    onLeave,
    mayShareAtFirst = false,
  } = props;
  const [mayShare, setMayShare] = useState(mayShareAtFirst);
  const { busy, problem, submit } = useSubmission();

  return (
    <BoothLayout
      onLeave={onLeave}
      cue={<ScreenTitle title={title} className={styles.title} />}
      picture={
        <SeatedFrame
          seat={seat}
          guide={false}
          mine={<StillHalf photo={photo} label="Your half" />}
          theirs={other}
        />
      }
      controls={
        <>
          <SwitchRow
            label="They can share the finished picture"
            hint="Off keeps it between you two. You can each save it either way."
            checked={mayShare}
            onChange={setMayShare}
          />
          <Button busy={busy} onClick={() => void submit(() => onSend(mayShare))}>
            {sendLabel}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={onRetake}>
            Take it again
          </Button>
          {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
          <p className={styles.soft}>{explanation}</p>
        </>
      }
    />
  );
}
