import { useCallback, useState } from "react";
import { failureMessage } from "./failure-message.ts";

interface Submission {
  readonly busy: boolean;
  /** What to tell the person after a failure. Cleared on the next try. */
  readonly problem: string | null;
  /** Runs the request once at a time and turns a failure into a message. */
  readonly submit: (request: () => Promise<void>) => Promise<void>;
}

export function useSubmission(): Submission {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = useCallback(async (request: () => Promise<void>) => {
    setBusy(true);
    setProblem(null);
    try {
      await request();
    } catch (error) {
      setProblem(failureMessage(error));
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, problem, submit };
}
