import { X } from "lucide-react";
import type { ReactNode } from "react";
import { PipAndFig } from "../../../mascots/index.ts";
import { IconButton, ScreenTitle } from "../../../ui/index.ts";
import styles from "./KeepStage.module.css";

interface KeepStageProps {
  /** The printer, or the strip at rest. */
  readonly print: ReactNode;
  /** Absent while the strip is printing, when nothing should compete with it. */
  readonly children: ReactNode;
  readonly tools?: ReactNode;
  readonly onLeave: () => void;
}

/** The good news, with the two who came to see it. */
export function Ready() {
  return (
    <div className={styles.ready}>
      <ScreenTitle title="Your strip is ready" className={styles.title} />
      <PipAndFig className={styles.guests} />
    </div>
  );
}

/** The smaller things to do next, in pairs. */
export function Extras({ children }: { readonly children: ReactNode }) {
  return <div className={styles.extras}>{children}</div>;
}

/** The finished strip in the dark, and a sheet of paper with what to do next. */
export function KeepStage({ print, children, tools, onLeave }: KeepStageProps) {
  return (
    <div className={styles.keep} data-theme="booth">
      <header className={styles.bar}>
        <IconButton
          label="Leave the booth"
          icon={<X size={24} strokeWidth={1.5} aria-hidden />}
          onClick={onLeave}
        />
        <div className={styles.tools}>{tools}</div>
      </header>
      <main className={styles.main}>
        <div className={styles.print}>{print}</div>
        {children && (
          <div className={styles.choices} data-theme="paper">
            {children}
          </div>
        )}
      </main>
    </div>
  );
}
