import { useEffect, useState } from "react";
import { LOOKS, type LookId, Mascot, wardrobe } from "../../../mascots/index.ts";
import { ButtonLink } from "../../../ui/index.ts";
import styles from "./NewLook.module.css";

/** Counts this picture towards the wardrobe, and shows what it earned, if anything. */
export function NewLook({ pictureId }: { readonly pictureId: string }) {
  const [look, setLook] = useState<LookId | null>(null);
  useEffect(() => {
    const [earned] = wardrobe.countPicture(pictureId);
    if (earned) setLook(earned);
  }, [pictureId]);
  if (!look) return null;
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
