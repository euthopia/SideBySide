import { useEffect, useState } from "react";
import { LOOKS, type LookId, Mascot, wardrobe } from "../../../mascots/index.ts";
import { ButtonLink } from "../../../ui/index.ts";
import styles from "./NewLook.module.css";

/** Counts a picture towards the wardrobe once it is finished, and keeps hold of what it earned. */
export function useNewLook(pictureId: string | null, isFinished: boolean): LookId | null {
  const [look, setLook] = useState<LookId | null>(null);
  useEffect(() => {
    if (!isFinished || pictureId === null) return;
    const [earned] = wardrobe.countPicture(pictureId);
    if (earned) setLook(earned);
  }, [pictureId, isFinished]);
  return look;
}

export function NewLook({ look }: { readonly look: LookId }) {
  return (
    <div className={styles.look}>
      <Mascot who="pip" look={look} />
      <div>
        <p role="status">
          New for Pip and Fig: <strong>{LOOKS[look].name}</strong>
        </p>
        <ButtonLink to="/wardrobe" variant="quiet">
          Open the wardrobe
        </ButtonLink>
      </div>
    </div>
  );
}
