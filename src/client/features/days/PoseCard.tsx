import { promptText, seamPoseOf } from "@shared/booth/prompts.ts";
import { SeamPoseGuide } from "../../art/index.ts";
import styles from "./PoseCard.module.css";

/** The pose of the day on a blank print: drawn when it meets in the middle, in words when it doesn’t. */
export function PosePicture({ promptId }: { readonly promptId: string }) {
  const pose = seamPoseOf(promptId);
  return (
    <div className={styles.picture} aria-hidden="true">
      {pose ? (
        <SeamPoseGuide pose={pose} side="both" className={styles.drawing} />
      ) : (
        <span>{promptText(promptId)}</span>
      )}
    </div>
  );
}

/** The same, framed and captioned. */
export function PoseCard({ promptId }: { readonly promptId: string }) {
  return (
    <figure className={styles.card} data-theme="paper">
      <PosePicture promptId={promptId} />
      <figcaption>
        Today: <strong>{promptText(promptId)}</strong>
      </figcaption>
    </figure>
  );
}
