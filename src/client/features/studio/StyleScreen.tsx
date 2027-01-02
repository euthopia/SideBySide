import { Redirect, useLocation } from "wouter";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { chosenStyle, linkToStyle, styleFrom } from "../../style/index.ts";
import { ScreenTitle } from "../../ui/index.ts";
import Studio from "./Studio.tsx";
import styles from "./StudioScreen.module.css";

interface StyleScreenProps {
  readonly film: string;
  readonly frame: string;
}

/**
 * Where a shared style leads: that exact look, ready to use or to change. The address follows every
 * change, so a refresh or a copied address is always what is on the bench.
 */
export default function StyleScreen({ film, frame }: StyleScreenProps) {
  const [, navigate] = useLocation();
  const style = styleFrom(film, frame);
  if (!style) return <Redirect to="/" replace />;
  return (
    <div className={styles.page}>
      <PlacesBar />
      <main className={styles.main}>
        <div className={styles.words}>
          <ScreenTitle title="Want a photo like this?" className={styles.title} />
          <p>A photobooth for two people in two places. Start with this look, or change it.</p>
        </div>
        <Studio
          style={style}
          onChange={(next) => {
            chosenStyle.set(next);
            navigate(new URL(linkToStyle(next)).pathname, { replace: true });
          }}
        />
      </main>
    </div>
  );
}
