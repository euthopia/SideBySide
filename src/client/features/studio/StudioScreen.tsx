import { PlacesBar } from "../../app/PlacesBar.tsx";
import { ScreenTitle } from "../../ui/index.ts";
import Studio from "./Studio.tsx";
import styles from "./StudioScreen.module.css";

/** Every film on every paper, as a place of its own. */
export default function StudioScreen() {
  return (
    <div className={styles.page} data-theme="booth">
      <PlacesBar />
      <main className={styles.main}>
        <ScreenTitle title="Studio" className={styles.title} />
        <Studio />
      </main>
    </div>
  );
}
