import { MeetingHeart } from "../../../ui/index.ts";
import styles from "./Developing.module.css";

/** In place of a strip that is still being put together. */
export function Developing() {
  return (
    <div className={styles.developing} role="status">
      <MeetingHeart />
      <span>Developing</span>
    </div>
  );
}
