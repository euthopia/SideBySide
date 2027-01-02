import styles from "./LargePhoto.module.css";
import { RowPhoto } from "./RowPhoto.tsx";
import type { SlotPhoto } from "./ShotRow.tsx";

interface LargePhotoProps {
  readonly photo: SlotPhoto;
  readonly alt: string;
}

/** One photo as big as the viewfinder it came from. */
export function LargePhoto({ photo, alt }: LargePhotoProps) {
  if (typeof photo === "object") return <RowPhoto row={photo} alt={alt} />;
  return (
    <div className={styles.pending}>
      {photo === "arriving" && <p role="status">The other half is on its way</p>}
    </div>
  );
}
