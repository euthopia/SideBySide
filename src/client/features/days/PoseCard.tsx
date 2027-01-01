import { promptText, seamPoseOf } from "@shared/booth/prompts.ts";
import { SeamPoseGuide } from "../../art/index.ts";
import styles from "./days.module.css";

/** The pose of the day on a blank print. Drawn when it meets in the middle, in words when it doesn’t. */
export function PoseCard({ promptId }: { readonly promptId: string }) {
  const pose = seamPoseOf(promptId);
  return (
    <figure className={styles.poseCard}>
      <div className={styles.blankPrint}>
        {pose ? (
          <SeamPoseGuide pose={pose} side="both" className={styles.poseArt} />
        ) : (
          <span aria-hidden="true" className={styles.poseWords}>
            {promptText(promptId)}
          </span>
        )}
      </div>
      <figcaption>
        Today’s pose: <strong>{promptText(promptId)}</strong>
      </figcaption>
    </figure>
  );
}
