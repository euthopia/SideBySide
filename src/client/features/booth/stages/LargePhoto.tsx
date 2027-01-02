import { useObjectUrl } from "../hooks/useObjectUrl.ts";
import styles from "./LargePhoto.module.css";
import { RowPhoto } from "./RowPhoto.tsx";
import type { SlotPhoto } from "./ShotRow.tsx";

/** One person's half of a photo, and which side of the line it is on. */
export interface OwnHalf {
  readonly photo: Blob;
  readonly side: "left" | "right";
}

interface LargePhotoProps {
  readonly photo: SlotPhoto;
  readonly alt: string;
  /** Shown while the other half is on its way. */
  readonly ownHalf?: OwnHalf | undefined;
}

/** One photo as big as the viewfinder it came from. */
export function LargePhoto({ photo, alt, ownHalf }: LargePhotoProps) {
  if (typeof photo === "object") return <RowPhoto row={photo} alt={alt} />;
  const isArriving = photo === "arriving";
  return (
    <div className={styles.pending} data-half={isArriving ? ownHalf?.side : undefined}>
      {isArriving && ownHalf && <Half {...ownHalf} />}
      {isArriving && <p role="status">The other half is on its way</p>}
      {photo === "lost" && (
        <p role="status">It’s on the device you used before. Take it again to have it here too.</p>
      )}
    </div>
  );
}

function Half({ photo }: OwnHalf) {
  const url = useObjectUrl(photo);
  return url && <img src={url} alt="Your half" />;
}
