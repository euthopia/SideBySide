import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Button, IconButton, InlineNotice, ScreenTitle } from "../../../ui/index.ts";
import type { Rendered } from "../hooks/useRendered.ts";
import styles from "./DecorateStage.module.css";

interface DecorateStageProps {
  readonly title: string;
  /** The strip exactly as it will print. */
  readonly strip: Rendered;
  readonly stripAlt: string;
  readonly frames: ReactNode;
  readonly details: ReactNode;
  readonly action: ReactNode;
  /** Switches the controls off while no change could reach the room. */
  readonly offline?: boolean;
  readonly onBack: () => void;
}

export function DecorateStage({
  title,
  strip,
  stripAlt,
  frames,
  details,
  action,
  offline = false,
  onBack,
}: DecorateStageProps) {
  return (
    <div className={styles.decorate}>
      <header className={styles.bar}>
        <IconButton
          label="Back to the photos"
          icon={<ArrowLeft size={24} strokeWidth={1.5} aria-hidden />}
          disabled={offline}
          onClick={onBack}
        />
      </header>
      <main className={styles.main}>
        <ScreenTitle title={title} className={styles.title} />
        <div className={styles.strip} aria-busy={strip.status === "drawing"}>
          {strip.url ? (
            <img src={strip.url} alt={stripAlt} width={1080} height={3240} />
          ) : (
            <p role="status">Putting the strip together</p>
          )}
        </div>
        <fieldset className={styles.frames} disabled={offline}>
          {frames}
        </fieldset>
        <fieldset className={styles.details} disabled={offline}>
          {strip.status === "failed" && (
            <InlineNotice tone="problem">
              The strip couldn’t be drawn. Your photos are safe.{" "}
              <Button variant="quiet" onClick={strip.retry}>
                Draw it again
              </Button>
            </InlineNotice>
          )}
          {details}
        </fieldset>
        <fieldset className={styles.action} disabled={offline}>
          {action}
        </fieldset>
      </main>
    </div>
  );
}
