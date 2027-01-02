import { ArrowLeft } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Button, IconButton, InlineNotice, ScreenTitle } from "../../../ui/index.ts";
import type { Rendered } from "../hooks/useRendered.ts";
import styles from "./DecorateStage.module.css";
import { Developing } from "./Developing.tsx";
import { type Section, Sections } from "./Sections.tsx";

interface DecorateStageProps {
  readonly title: string;
  /** The strip exactly as it will print. */
  readonly strip: Rendered;
  readonly stripAlt: string;
  /** How many times taller than wide it is. */
  readonly ratio?: number;
  readonly sections: readonly Section[];
  readonly action: ReactNode;
  /** Switches the controls off while no change could reach the room. */
  readonly offline?: boolean;
  readonly onBack: () => void;
}

/** The strip on show, and one small panel of choices at a time. */
export function DecorateStage({
  title,
  strip,
  stripAlt,
  ratio = 3,
  sections,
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
        <ScreenTitle title={title} className={styles.title} />
      </header>
      <main className={styles.main}>
        <div className={styles.table} data-theme="cherry">
          <div
            className={styles.strip}
            style={{ "--print-ratio": ratio } as CSSProperties}
            aria-busy={strip.status === "drawing"}
          >
            {strip.url ? (
              // It develops once. After that a new paper is simply there, because somebody is comparing.
              <img data-develop src={strip.url} alt={stripAlt} />
            ) : (
              <Developing />
            )}
          </div>
        </div>
        <fieldset className={styles.choices} disabled={offline}>
          {strip.status === "failed" && (
            <InlineNotice tone="problem">
              The strip couldn’t be drawn. Your photos are safe.{" "}
              <Button variant="quiet" onClick={strip.retry}>
                Draw it again
              </Button>
            </InlineNotice>
          )}
          <Sections sections={sections} />
        </fieldset>
        <fieldset className={styles.action} disabled={offline}>
          {action}
        </fieldset>
      </main>
    </div>
  );
}
