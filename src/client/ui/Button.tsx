import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** One primary per screen. "quiet" is a text button. */
  readonly variant?: "primary" | "secondary" | "quiet";
  readonly icon?: ReactNode;
  /** Keeps the label, blocks presses and announces the wait. */
  readonly busy?: boolean;
}

export function Button({
  variant = "primary",
  icon,
  busy = false,
  disabled,
  children,
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={[styles.button, styles[variant], className].filter(Boolean).join(" ")}
    >
      {icon}
      {children}
    </button>
  );
}
