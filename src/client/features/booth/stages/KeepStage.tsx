import { X } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "../../../ui/index.ts";
import styles from "./KeepStage.module.css";

interface KeepStageProps {
  /** The printer, or the strip at rest. */
  readonly print: ReactNode;
  /** Absent while the strip is printing, when nothing should compete with it. */
  readonly children: ReactNode;
  readonly tools?: ReactNode;
  readonly onLeave: () => void;
}

/** Blush paper with the finished strip on it, and what to do with the strip. */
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
