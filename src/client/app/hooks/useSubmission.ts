import { useCallback, useRef, useState } from "react";
import { failureMessage } from "./failure-message.ts";

interface Submission {
  readonly busy: boolean;
  /** What to tell the person after a failure. Cleared on the next try. */
  readonly problem: string | null;
  /** Runs the request once at a time and turns a failure into a message. */
  readonly submit: (request: () => Promise<void>) => Promise<void>;
}

export function useSubmission(): Submission {
  const isSending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = useCallback(async (request: () => Promise<void>) => {
    // Asked here and not of `busy`, because two quick taps arrive before the screen changes.
    if (isSending.current) return;
    isSending.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await request();
    } catch (error) {
      setProblem(failureMessage(error));
    } finally {
      isSending.current = false;
      setBusy(false);
    }
  }, []);

  return { busy, problem, submit };
}
