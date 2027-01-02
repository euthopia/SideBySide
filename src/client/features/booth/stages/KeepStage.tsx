import { Camera, Pencil, RefreshCw, Sticker, X } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { PipAndFig } from "../../../mascots/index.ts";
import { celebrate } from "../../../stickers/index.ts";
import { IconButton, ScreenTitle } from "../../../ui/index.ts";
import type { Keepsake } from "../hooks/useKeepsake.ts";
import { Dock, Tool } from "./Dock.tsx";
import styles from "./KeepStage.module.css";

const ICON = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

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

interface ReadyProps {
  /** They have seen this page before, and it is no longer news. */
  readonly again?: boolean;
}

/** The good news, with the two who came to see it. */
export function Ready({ again = false }: ReadyProps) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as the page opens.
  useEffect(() => (again ? undefined : celebrate()), []);
  return (
    <div className={styles.ready}>
      <ScreenTitle title="Your strip is ready" className={styles.title} />
      <PipAndFig className={styles.guests} />
    </div>
  );
}

/** What else to do with it, smaller than saving and sharing and always on one line. */
export function NextSteps({ children }: { readonly children: ReactNode }) {
  return (
    <div className={styles.next}>
      <Dock>{children}</Dock>
    </div>
  );
}

interface AddStickersProps {
  readonly keepsake: Keepsake;
  /** Takes the print in the shape on show. */
  readonly onStart: (picture: Blob) => void;
}

export function AddStickers({ keepsake: { still }, onStart }: AddStickersProps) {
  const { blob, status } = still;
  return (
    <Tool
      icon={<Sticker {...ICON} />}
      label="Stickers"
      name="Add stickers"
      disabled={!blob || status !== "ready"}
      onClick={() => blob && onStart(blob)}
    />
  );
}

interface StepProps {
  readonly disabled?: boolean;
  readonly onClick: () => void;
}

export function EditAgainTool(props: StepProps) {
  return <Tool icon={<Pencil {...ICON} />} label="Edit" name="Edit again" {...props} />;
}

/** For the one photo somebody only dislikes once it is printed. */
export function RetakeTool(props: StepProps) {
  return <Tool icon={<RefreshCw {...ICON} />} label="Retake" name="Retake a photo" {...props} />;
}

export function MakeAnotherTool(props: StepProps) {
  return <Tool icon={<Camera {...ICON} />} label="Another" name="Make another" {...props} />;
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
