import type { ReactNode } from "react";
import { Button, InlineNotice } from "../../../ui/index.ts";
import { gifFile } from "../hooks/useKeepsake.ts";
import type { Rendered } from "../hooks/useRendered.ts";
import styles from "./GifKeepsake.module.css";

interface GifKeepsakeProps {
  readonly gif: Rendered;
  readonly onRequest: () => void;
  readonly onSave: (files: readonly File[]) => void;
  /** Sharing controls for the GIF, which is agreed separately from the strip. */
  readonly sharing: (files: readonly File[]) => ReactNode;
}

/** The same four photos as a silent loop. */
export function GifKeepsake({ gif, onRequest, onSave, sharing }: GifKeepsakeProps) {
  if (gif.status === "failed") {
    return (
      <InlineNotice tone="problem">
        The GIF didn’t work out. Your strip is still here to save.{" "}
        <Button variant="quiet" onClick={gif.retry}>
          Try again
        </Button>
      </InlineNotice>
    );
  }
  if (!gif.blob || !gif.url) {
    return (
      <Button variant="secondary" busy={gif.status === "drawing"} onClick={onRequest}>
        {gif.status === "drawing" ? "Making the GIF" : "Make a GIF"}
      </Button>
    );
  }
  const files = [gifFile(gif.blob)];
  return (
    <section className={styles.gif} aria-labelledby="gif-title">
      <img src={gif.url} alt="Your four photos, looping" />
      <div>
        <h2 id="gif-title">The GIF</h2>
        <Button variant="secondary" onClick={() => onSave(files)}>
          Save GIF
        </Button>
        {sharing(files)}
      </div>
    </section>
  );
}
