import { type ReactNode, useState } from "react";
import { Button, ScreenTitle } from "../../../ui/index.ts";
import { BoothLayout } from "./BoothLayout.tsx";
import { ChoiceRow } from "./ChoiceRow.tsx";
import styles from "./ReviewStage.module.css";
import { RowPhoto } from "./RowPhoto.tsx";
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
  readonly retakesLeft: readonly number[];
  readonly comparison: RetakeComparison | null;
  /** Why retaking isn't possible right now. */
  readonly retakeBlocked: string | null;
  /** Why the last shot didn't happen. Takes the place of the usual line under the title. */
  readonly notice: string | null;
  readonly offline?: boolean;
  readonly tools: ReactNode;
  readonly onLeave: () => void;
  readonly onRetake: (slot: number) => void;
  readonly onJudge: (acceptNew: boolean) => void;
  readonly onContinue: () => void;
}

/** Look through the four photos, take one again, and decide between the two versions. */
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
  retakeBlocked,
  notice,
  tools,
  offline = false,
  onLeave,
  onRetake,
  onContinue,
}: ReviewStageProps) {
  const [selected, setSelected] = useState(0);
  const left = retakesLeft[selected] ?? 0;

  return (
    <BoothLayout
      onLeave={onLeave}
      tools={tools}
      offline={offline}
      cue={
        <>
          <ScreenTitle title="Your four photos" className={styles.title} />
          <p role="status">{notice ?? "Tap one to look closer or take it again."}</p>
        </>
      }
      picture={<LargePhoto photo={photos[selected] ?? "empty"} alt={`Photo ${selected + 1}`} />}
      controls={
        <>
          <ShotRow photos={photos} current={selected} onSelect={setSelected} />
          <div className={styles.retake}>
            <Button
              variant="secondary"
              disabled={left === 0 || retakeBlocked !== null}
              onClick={() => onRetake(selected)}
            >
              Take photo {selected + 1} again
            </Button>
            <p>{retakeBlocked ?? triesLeft(left)}</p>
          </div>
          <Button onClick={onContinue}>Choose a frame</Button>
        </>
      }
    />
  );
}

function CompareRetake({
  comparison,
  tools,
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

function LargePhoto({ photo, alt }: { readonly photo: SlotPhoto; readonly alt: string }) {
  if (typeof photo === "object") return <RowPhoto row={photo} alt={alt} />;
  return (
    <div className={styles.pending}>
      {photo === "arriving" && <p role="status">The other half is on its way</p>}
    </div>
  );
}

function triesLeft(left: number): string {
  if (left === 0) return "No tries left for this one";
  return left === 1 ? "1 try left" : `${left} tries left`;
}
