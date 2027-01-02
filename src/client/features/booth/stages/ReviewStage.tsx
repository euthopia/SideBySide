import type { PhotoShape } from "@shared/booth/vocabulary.ts";
import { type ReactNode, useState } from "react";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import { BoothLayout } from "./BoothLayout.tsx";
import { ChoiceRow } from "./ChoiceRow.tsx";
import { PartingCurtain } from "./Curtain.tsx";
import { LargePhoto } from "./LargePhoto.tsx";
import styles from "./ReviewStage.module.css";
import { ShotRow, type SlotPhoto } from "./ShotRow.tsx";

export interface RetakeComparison {
  readonly slot: number;
  readonly kept: SlotPhoto;
  readonly challenger: SlotPhoto;
  /** This device's person has already chosen the new one. */
  readonly chosen: boolean;
  /** Where the decision stands, such as "Jay prefers the new one". */
  readonly standing: string;
}

interface ReviewStageProps {
  readonly photos: readonly SlotPhoto[];
  /** For each photo. Left out where there is no end to them. */
  readonly retakesLeft?: readonly number[];
  readonly shape?: PhotoShape;
  readonly comparison: RetakeComparison | null;
  /** Why retaking isn't possible right now. */
  readonly retakeBlocked: string | null;
  /** Why the last shot didn't happen. Takes the place of the usual line under the title. */
  readonly notice: string | null;
  /** Keeps each photo behind a curtain until someone looks at it for the first time. */
  readonly unveil?: boolean;
  readonly offline?: boolean;
  readonly tools: ReactNode;
  readonly onLeave: () => void;
  readonly onRetake: (slot: number) => void;
  /** While another photo is on its way, which would be lost by moving on. */
  readonly busy?: boolean;
  /** Another way to replace the photo on show. Takes the place of counting tries. */
  readonly replaceWith?: (slot: number) => ReactNode;
  readonly onJudge: (acceptNew: boolean) => void;
  readonly onContinue: () => void;
}

/** Look through the photos, take one again, and decide between the two versions. */
export function ReviewStage(props: ReviewStageProps) {
  const { comparison } = props;
  return comparison ? (
    <CompareRetake key={comparison.slot} {...props} comparison={comparison} />
  ) : (
    <LookThrough {...props} />
  );
}

function LookThrough({
  photos,
  retakesLeft,
  shape,
  retakeBlocked,
  notice,
  unveil = false,
  tools,
  offline = false,
  onLeave,
  onRetake,
  replaceWith,
  busy = false,
  onContinue,
}: ReviewStageProps) {
  // The last one is the only one nobody has had a good look at yet.
  const [selected, setSelected] = useState(unveil ? 0 : photos.length - 1);
  const [seen, setSeen] = useState<readonly number[]>([0]);
  const left = retakesLeft ? (retakesLeft[selected] ?? 0) : Number.POSITIVE_INFINITY;
  const look = (slot: number) => {
    setSelected(slot);
    setSeen((before) => (before.includes(slot) ? before : [...before, slot]));
  };
  const shown = photos.map(
    (photo, slot): SlotPhoto =>
      unveil && typeof photo === "object" && !seen.includes(slot) ? "secret" : photo,
  );
  const large = <LargePhoto photo={shown[selected] ?? "empty"} alt={`Photo ${selected + 1}`} />;

  return (
    <BoothLayout
      onLeave={onLeave}
      tools={tools}
      offline={offline}
      shape={shape}
      cue={
        <>
          <ScreenTitle
            title={photos.length === 6 ? "Your six photos" : "Your four photos"}
            className={styles.title}
          />
          <p role="status">
            {notice ??
              (replaceWith ? retakeBlocked : null) ??
              "Tap one to look closer or change it."}
          </p>
        </>
      }
      picture={unveil ? <PartingCurtain key={selected}>{large}</PartingCurtain> : large}
      controls={
        <>
          <ShotRow photos={shown} current={selected} onSelect={look} />
          <div className={styles.retake}>
            <Button
              variant="secondary"
              disabled={left === 0 || retakeBlocked !== null || busy}
              onClick={() => onRetake(selected)}
            >
              Retake photo {selected + 1}
            </Button>
            {replaceWith?.(selected) ?? <p>{retakeBlocked ?? triesLeft(left)}</p>}
          </div>
          <Button disabled={busy} onClick={onContinue}>
            Choose a frame
          </Button>
        </>
      }
    />
  );
}

function CompareRetake({
  comparison,
  tools,
  shape,
  offline = false,
  onLeave,
  onJudge,
}: ReviewStageProps & { readonly comparison: RetakeComparison }) {
  const [shown, setShown] = useState<"new" | "earlier">("new");
  const { slot, chosen, standing } = comparison;
  const photo = shown === "new" ? comparison.challenger : comparison.kept;

  return (
    <BoothLayout
      onLeave={onLeave}
      tools={tools}
      offline={offline}
      shape={shape}
      cue={
        <>
          <ScreenTitle title="Which one stays?" className={styles.title} />
          <p role="status">{standing}</p>
        </>
      }
      picture={<LargePhoto photo={photo} alt={`Photo ${slot + 1}, the ${shown} one`} />}
      controls={
        <>
          <ChoiceRow
            legend="Version on show"
            legendHidden
            options={[
              { value: "new", label: "New" },
              { value: "earlier", label: "Earlier" },
            ]}
            value={shown}
            onChange={setShown}
          />
          {!chosen && <Button onClick={() => onJudge(true)}>Use the new one</Button>}
          <Button variant="secondary" onClick={() => onJudge(false)}>
            Keep the earlier one
          </Button>
        </>
      }
    />
  );
}

function triesLeft(left: number): string {
  if (left === 0) return "No tries left for this one";
  return left === 1 ? "1 try left" : `${left} tries left`;
}
