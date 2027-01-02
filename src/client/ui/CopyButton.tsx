import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./Button.tsx";
import styles from "./CopyButton.module.css";

/** Long enough to read, short enough that the button says what it does again. */
const CONFIRMED_FOR_MS = 2_000;

interface CopyButtonProps {
  readonly text: string;
  readonly label: string;
  readonly variant?: "primary" | "secondary" | "quiet";
}

/** Copies text and says so. When the browser refuses, it shows the text ready to copy by hand. */
export function CopyButton({ text, label, variant = "secondary" }: CopyButtonProps) {
  const [outcome, setOutcome] = useState<"copied" | "refused" | null>(null);

  useEffect(() => {
    if (outcome !== "copied") return;
    const timer = setTimeout(() => setOutcome(null), CONFIRMED_FOR_MS);
    return () => clearTimeout(timer);
  }, [outcome]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOutcome("copied");
    } catch {
      setOutcome("refused");
    }
  };

  const Icon = outcome === "copied" ? Check : Copy;
  return (
    <div className={styles.copy}>
      <Button
        variant={variant}
        icon={<Icon size={20} strokeWidth={1.5} aria-hidden />}
        onClick={copy}
      >
        {outcome === "copied" ? "Copied" : label}
      </Button>
      <span className="visually-hidden" role="status">
        {outcome === "copied" && "Copied"}
      </span>
      {outcome === "refused" && (
        <label className={styles.byHand}>
          Your browser blocked copying. Select this and copy it yourself.
          <input readOnly value={text} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </div>
  );
}
