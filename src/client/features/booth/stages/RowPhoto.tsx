import type { StripRow } from "../../../booth/contracts.ts";
import { useObjectUrl } from "../hooks/useObjectUrl.ts";
import styles from "./RowPhoto.module.css";

interface RowPhotoProps {
  readonly row: StripRow;
  readonly alt: string;
}

/** One finished photo in its 4:3 frame: two halves that meet, or a whole picture. */
export function RowPhoto({ row, alt }: RowPhotoProps) {
  return (
    <span className={styles.photo} role="img" aria-label={alt}>
      {row.kind === "split" ? (
        <>
          <Still blob={row.left} />
          <Still blob={row.right} />
        </>
      ) : (
        <Still blob={row.photo} />
      )}
    </span>
  );
}

function Still({ blob }: { readonly blob: Blob }) {
  const url = useObjectUrl(blob);
  return <span className={styles.still}>{url && <img src={url} alt="" />}</span>;
}
