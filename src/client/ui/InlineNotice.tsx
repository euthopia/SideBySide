import { CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./InlineNotice.module.css";

interface InlineNoticeProps {
  /** "problem" interrupts a screen reader; "info" waits its turn. */
  readonly tone: "info" | "problem";
  readonly children: ReactNode;
}

export function InlineNotice({ tone, children }: InlineNoticeProps) {
  const Icon = tone === "problem" ? CircleAlert : Info;
  return (
    <div
      role={tone === "problem" ? "alert" : "status"}
      className={`${styles.notice} ${styles[tone]}`}
    >
      <Icon size={20} strokeWidth={1.5} aria-hidden />
      <div>{children}</div>
    </div>
  );
}
