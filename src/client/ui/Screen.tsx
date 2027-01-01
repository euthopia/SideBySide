import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useLocation } from "wouter";
import { Wordmark } from "../art/index.ts";
import { IconButton } from "./IconButton.tsx";
import styles from "./Screen.module.css";
import { ScreenTitle } from "./ScreenTitle.tsx";

interface ScreenProps {
  /** The h1. It also names the browser tab and takes focus when it changes. */
  readonly title?: string;
  /** A path to return to, or what to do instead. */
  readonly back?: string | (() => void);
  /** Sits at the top right, across from the back button. */
  readonly aside?: ReactNode;
  /** The screen's picture or ticket. Above the text on phones, a full-height panel on wide screens. */
  readonly figure?: ReactNode;
  /** The main buttons, kept within thumb reach at the bottom on phones. */
  readonly actions?: ReactNode;
  readonly tone?: "paper" | "blush";
  readonly children?: ReactNode;
}

export function Screen({
  title,
  back,
  aside,
  figure,
  actions,
  tone = "paper",
  children,
}: ScreenProps) {
  return (
    <div className={`${styles.screen} ${styles[tone]}`} data-figure={figure ? "" : undefined}>
      <header className={styles.bar}>
        {back !== undefined && <BackButton back={back} />}
        <Wordmark className={styles.wordmark} />
        {aside && <div className={styles.aside}>{aside}</div>}
      </header>
      <main className={styles.main}>
        {title && <ScreenTitle title={title} />}
        {figure && <div className={styles.figure}>{figure}</div>}
        {children && <div className={styles.body}>{children}</div>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </main>
    </div>
  );
}

function BackButton({ back }: { readonly back: string | (() => void) }) {
  const [, navigate] = useLocation();
  const goBack = typeof back === "string" ? () => navigate(back) : back;
  return (
    <IconButton
      label="Back"
      icon={<ArrowLeft size={24} strokeWidth={1.5} aria-hidden />}
      onClick={goBack}
    />
  );
}
