import { Link } from "wouter";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { PipAndFig } from "../../mascots/index.ts";
import { ScreenTitle } from "../../ui/index.ts";
import Studio from "./Studio.tsx";
import styles from "./StudioScreen.module.css";

/** Every film on every paper, as a place of its own. */
export default function StudioScreen() {
  return (
    <div className={styles.page}>
      <PlacesBar />
      <main className={styles.main}>
        <div className={styles.heading}>
          <ScreenTitle title="Studio" className={styles.title} />
          <Link href="/wardrobe" className={styles.wardrobe}>
            <PipAndFig className={styles.pair} />
            The wardrobe
          </Link>
        </div>
        <Studio />
      </main>
    </div>
  );
}
