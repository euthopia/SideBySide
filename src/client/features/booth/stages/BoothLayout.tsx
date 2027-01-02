import type { PhotoShape } from "@shared/booth/vocabulary.ts";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "../../../ui/index.ts";
import styles from "./BoothLayout.module.css";

interface BoothLayoutProps {
  readonly onLeave: () => void;
  /** Sits in the middle of the bar. */
  readonly label?: ReactNode;
  readonly tools?: ReactNode;
  /** What to do right now. Above the picture on phones, where eyes stay close to the lens. */
  readonly cue: ReactNode;
  readonly picture: ReactNode;
  readonly controls: ReactNode;
  /** Of the picture. */
  readonly shape?: PhotoShape | undefined;
  /** Switches the controls off while nothing they ask for could reach the room. */
  readonly offline?: boolean;
}

/**
 * The booth while the camera or a large photo is on show. The picture keeps one position from
 * lining up to the last shutter. Beside the controls in landscape, above them in portrait.
 */
export function BoothLayout({
  onLeave,
  label,
  tools,
  cue,
  picture,
  controls,
  shape = "landscape",
  offline = false,
}: BoothLayoutProps) {
  return (
    <div className={styles.booth} data-theme="booth" data-shape={shape}>
      <header className={styles.bar}>
        <IconButton
          label="Leave the booth"
          icon={<X size={24} strokeWidth={1.5} aria-hidden />}
          onClick={onLeave}
        />
        <div className={styles.label}>{label}</div>
        <div className={styles.tools}>{tools}</div>
      </header>
      <main className={styles.stage}>
        <div className={styles.cue}>{cue}</div>
        <div className={styles.picture} data-theme="paper">
          {picture}
        </div>
        <fieldset className={styles.controls} disabled={offline}>
          {controls}
        </fieldset>
      </main>
    </div>
  );
}
