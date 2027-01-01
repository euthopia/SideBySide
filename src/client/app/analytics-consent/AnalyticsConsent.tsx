import { useId, useState } from "react";
import { analyticsConsent, type AnalyticsConsent as Consent } from "../../api/index.ts";
import { Button } from "../../ui/index.ts";
import styles from "./AnalyticsConsent.module.css";

interface AnalyticsConsentProps {
  /** Keep the line on screen after an answer, so it can be changed. For the privacy page. */
  readonly revisable?: boolean;
}

/** One line that asks to count steps. It never covers or blocks anything. */
export function AnalyticsConsent({ revisable = false }: AnalyticsConsentProps) {
  const [answer, setAnswer] = useState(() => analyticsConsent.get());
  const questionId = useId();

  if (answer !== "unset" && !revisable) return null;

  const choose = (consent: Consent) => {
    analyticsConsent.set(consent);
    setAnswer(consent);
  };

  return (
    <fieldset className={styles.consent} aria-describedby={questionId}>
      <legend className="visually-hidden">Counting steps</legend>
      <p id={questionId}>
        May we count which steps people reach? Only the step’s name is sent, never photos or names.
      </p>
      <div className={styles.answers}>
        <Button
          variant="secondary"
          aria-pressed={revisable ? answer === "granted" : undefined}
          onClick={() => choose("granted")}
        >
          Allow
        </Button>
        <Button
          variant="secondary"
          aria-pressed={revisable ? answer === "declined" : undefined}
          onClick={() => choose("declined")}
        >
          No thanks
        </Button>
      </div>
    </fieldset>
  );
}
