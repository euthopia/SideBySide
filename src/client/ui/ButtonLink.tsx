import type { ReactNode } from "react";
import { Link } from "wouter";
import styles from "./Button.module.css";

interface ButtonLinkProps {
  readonly to: string;
  readonly variant?: "primary" | "secondary" | "quiet";
  readonly icon?: ReactNode;
  readonly children: ReactNode;
}

/** A button that goes somewhere. It is a real link, so it can be opened in a new tab. */
export function ButtonLink({ to, variant = "primary", icon, children }: ButtonLinkProps) {
  return (
    <Link href={to} className={`${styles.button} ${styles[variant]}`}>
      {icon}
      {children}
    </Link>
  );
}
