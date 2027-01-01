import { useObjectUrl } from "../booth/hooks/useObjectUrl.ts";
import styles from "./heart.module.css";

/** A half that has already been taken, in its place in the frame. */
export function StillHalf({ photo, label }: { readonly photo: Blob; readonly label: string }) {
  const url = useObjectUrl(photo);
  return url && <img className={styles.still} src={url} alt={label} />;
}
