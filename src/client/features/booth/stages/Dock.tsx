import type { ReactNode } from "react";
import styles from "./Dock.module.css";

/** One row of camera tools, in the same place on every booth screen. */
export function Dock({ children }: { readonly children: ReactNode }) {
  return <div className={styles.dock}>{children}</div>;
}

interface ToolProps {
  readonly icon: ReactNode;
  /** One or two words under the icon. Part of `name`, so that saying it out loud presses it. */
  readonly label: string;
  readonly name: string;
  readonly on?: boolean;
  readonly disabled?: boolean;
  readonly onClick: () => void;
}

export function Tool({ icon, label, name, on, disabled, onClick }: ToolProps) {
  return (
    <button
      type="button"
      className={styles.tool}
      aria-label={name}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={styles.face}>{icon}</span>
      <span className={styles.label}>{label}</span>
    </button>
  );
}
