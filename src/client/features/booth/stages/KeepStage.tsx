import { X } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { PipAndFig } from "../../../mascots/index.ts";
import { celebrate } from "../../../stickers/index.ts";
import { Button, IconButton, ScreenTitle } from "../../../ui/index.ts";
import type { Keepsake } from "../hooks/useKeepsake.ts";
import styles from "./KeepStage.module.css";

interface KeepStageProps {
  /** The printer, or the strip at rest. */
  readonly print: ReactNode;
  /** Absent while the strip is printing, when nothing should compete with it. */
  readonly children: ReactNode;
  readonly tools?: ReactNode;
  /** How many times taller than wide the print is. */
  readonly ratio?: number;
  readonly onLeave: () => void;
}

/** The good news, with the two who came to see it. */
export function Ready() {
  useEffect(celebrate, []);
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

interface AddStickersProps {
  readonly keepsake: Keepsake;
  /** Takes the print in the format on show. */
  readonly onStart: (picture: Blob) => void;
}

export function AddStickers({ keepsake: { picture }, onStart }: AddStickersProps) {
  const { blob, status } = picture;
  return (
    <Button
      variant="secondary"
      disabled={!blob || status !== "ready"}
      onClick={() => blob && onStart(blob)}
    >
      Add stickers
    </Button>
  );
}

/** The finished strip in the dark, and a sheet of paper with what to do next. */
export function KeepStage({ print, children, tools, ratio = 3, onLeave }: KeepStageProps) {
  return (
    <div
      className={styles.keep}
      data-theme="cherry"
      style={{ "--print-ratio": ratio } as CSSProperties}
    >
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
