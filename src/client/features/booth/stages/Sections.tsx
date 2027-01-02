import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";
import styles from "./Sections.module.css";

export interface Section {
  readonly name: string;
  readonly content: ReactNode;
}

/** A few groups of choices that share one place, so none of them has to be scrolled to. */
export function Sections({ sections }: { readonly sections: readonly Section[] }) {
  const id = useId();
  const [open, setOpen] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const shown = Math.min(open, sections.length - 1);

  const move = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (shown + step + sections.length) % sections.length;
    setOpen(next);
    tabs.current?.querySelectorAll("button")[next]?.focus();
  };

  return (
    <div className={styles.sections}>
      <div ref={tabs} className={styles.tabs} role="tablist" onKeyDown={move}>
        {sections.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel`}
            aria-selected={index === shown}
            tabIndex={index === shown ? 0 : -1}
            onClick={() => setOpen(index)}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        key={shown}
        className={styles.panel}
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${shown}`}
      >
        {sections[shown]?.content}
      </div>
    </div>
  );
}
