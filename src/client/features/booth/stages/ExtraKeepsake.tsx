import { type ReactNode, useId } from "react";
import { Button, InlineNotice } from "../../../ui/index.ts";
import type { Rendered } from "../hooks/useRendered.ts";
import styles from "./ExtraKeepsake.module.css";

interface ExtraKeepsakeProps {
  /** What it is called in a sentence, such as "GIF" or "video". */
  readonly noun: string;
  readonly made: Rendered;
  /** Shows the finished thing at the given address. */
  readonly preview: (url: string) => ReactNode;
  readonly asFile: (blob: Blob) => File;
  readonly onRequest: () => void;
  readonly onSave: (files: readonly File[]) => void;
  /** Sharing controls for this one thing, which is agreed separately from the strip. */
  readonly sharing: (files: readonly File[]) => ReactNode;
}

/** Another way to keep the same four photos, made only when somebody asks. */
export function ExtraKeepsake({
  noun,
  made,
  preview,
  asFile,
  onRequest,
  onSave,
  sharing,
}: ExtraKeepsakeProps) {
  const titleId = useId();
  if (made.status === "failed") {
    return (
      <InlineNotice tone="problem">
        The {noun} didn’t work out. Your strip is still here to save.{" "}
        <Button variant="quiet" onClick={made.retry}>
          Try again
        </Button>
      </InlineNotice>
    );
  }
  if (!made.blob || !made.url) {
    return (
      <Button variant="secondary" busy={made.status === "drawing"} onClick={onRequest}>
        {made.status === "drawing" ? `Making the ${noun}` : `Make a ${noun}`}
      </Button>
    );
  }
  const files = [asFile(made.blob)];
  return (
    <section className={styles.extra} aria-labelledby={titleId}>
      {preview(made.url)}
      <div>
        <h2 id={titleId}>The {noun}</h2>
        <Button variant="secondary" onClick={() => onSave(files)}>
          Save {noun}
        </Button>
        {sharing(files)}
      </div>
    </section>
  );
}
