import { useEffect, useRef } from "react";
import styles from "./Screen.module.css";

const PRODUCT = "Side by Side";

interface ScreenTitleProps {
  readonly title: string;
  readonly className?: string | undefined;
}

/**
 * The one h1. It names the browser tab and takes focus when a new screen arrives, so keyboard and
 * screen reader users start at the top. The first page load is left to the browser.
 */
export function ScreenTitle({ title, className = styles.title }: ScreenTitleProps) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${title} | ${PRODUCT}`;
    if (navigator.userActivation?.hasBeenActive ?? true)
      ref.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {title}
    </h1>
  );
}
