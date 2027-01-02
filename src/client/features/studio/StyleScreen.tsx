import { Redirect } from "wouter";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { styleFrom, styleName } from "../../style/index.ts";
import { ScreenTitle } from "../../ui/index.ts";
import Studio from "./Studio.tsx";
import styles from "./StudioScreen.module.css";

interface StyleScreenProps {
  readonly film: string;
  readonly frame: string;
}

/** Where a shared style leads: that exact look, ready to use or to change. */
export default function StyleScreen({ film, frame }: StyleScreenProps) {
  const style = styleFrom(film, frame);
  if (!style) return <Redirect to="/" replace />;
  return (
    <div className={styles.page} data-theme="booth">
      <PlacesBar />
      <main className={styles.main}>
        <div className={styles.words}>
          <ScreenTitle title={styleName(style)} className={styles.title} />
          <p>A photobooth for two people in two places. Start with this look, or change it.</p>
        </div>
        <Studio initial={style} />
      </main>
    </div>
  );
}
