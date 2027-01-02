import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { Wordmark } from "../art/index.ts";
import { IconButton } from "./IconButton.tsx";
import styles from "./Screen.module.css";
import { ScreenTitle } from "./ScreenTitle.tsx";
import { goBack } from "./way-back.ts";

interface ScreenProps {
  /** The h1. It also names the browser tab and takes focus when it changes. */
  readonly title?: string;
  /** Where back leads for someone who opened this page directly, or what to do instead. */
  readonly back?: string | (() => void);
  /** Sits at the top right, across from the back button. */
  readonly aside?: ReactNode;
  /** In place of the back button and the name, on pages that belong to one of the main places. */
  readonly bar?: ReactNode;
  /** The screen's picture or ticket, on its own stage. Above the words on phones, beside them on wide screens. */
  readonly figure?: ReactNode;
  /** The main buttons, always in reach at the bottom. */
  readonly actions?: ReactNode;
  readonly children?: ReactNode;
}

export function Screen({ title, back, aside, bar, figure, actions, children }: ScreenProps) {
  return (
    <div
      className={styles.screen}
      data-figure={figure ? "" : undefined}
      data-places={bar ? "" : undefined}
    >
      {bar ?? (
        <header className={styles.bar}>
          {back !== undefined && <BackButton back={back} />}
          <Wordmark className={styles.wordmark} />
          {aside && <div className={styles.aside}>{aside}</div>}
        </header>
      )}
      <main className={styles.main}>
        {figure && <div className={styles.figure}>{figure}</div>}
        <div className={styles.words}>
          {(title || (bar && aside)) && (
            <div className={styles.heading}>
              {title && <ScreenTitle title={title} className={styles.title} />}
              {bar && aside}
            </div>
          )}
          {children && <div className={styles.body}>{children}</div>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </main>
    </div>
  );
}

function BackButton({ back }: { readonly back: string | (() => void) }) {
  const [, navigate] = useLocation();
  const leave = typeof back === "string" ? () => goBack(() => navigate(back)) : back;
  return (
    <IconButton
      label="Back"
      icon={<ArrowLeft size={24} strokeWidth={1.5} aria-hidden />}
      onClick={leave}
    />
  );
}
