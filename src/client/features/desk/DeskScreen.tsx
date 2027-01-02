import type { LedgerSummary } from "@shared/ledger/protocol.ts";
import type { SwitchBoard } from "@shared/switches.ts";
import { type SubmitEvent, useId, useState } from "react";
import { readLedger, readSwitches } from "../../api/desk.ts";
import { ApiError } from "../../api/index.ts";
import { failureMessage } from "../../app/hooks/index.ts";
import { Button, InlineNotice, Screen, TextField } from "../../ui/index.ts";
import { GateOneReport } from "./GateOneReport.tsx";
import { Reports } from "./Reports.tsx";
import { Switches } from "./Switches.tsx";

interface Desk {
  /** Kept only while this page is open. */
  readonly password: string;
  readonly ledger: LedgerSummary;
  readonly board: SwitchBoard;
}

/** The owner's own page. Nothing links to it, and the server checks the password every time. */
export default function DeskScreen() {
  const [desk, setDesk] = useState<Desk | null>(null);
  if (!desk) return <SignIn onOpen={setDesk} />;
  return (
    <Screen title="Your desk" back="/">
      <GateOneReport counts={desk.ledger.counts} />
      <Switches password={desk.password} initial={desk.board} />
      <Reports reports={desk.ledger.reports} />
    </Screen>
  );
}

function SignIn({ onOpen }: { readonly onOpen: (desk: Desk) => void }) {
  const formId = useId();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const open = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      const [ledger, board] = await Promise.all([readLedger(password), readSwitches()]);
      onOpen({ password, ledger, board });
    } catch (error) {
      setProblem(signInProblem(error));
      setBusy(false);
    }
  };

  return (
    <Screen
      title="The owner’s desk"
      back="/"
      actions={
        <Button type="submit" form={formId} busy={busy} disabled={password === ""}>
          Open the desk
        </Button>
      }
    >
      <form id={formId} onSubmit={(event) => void open(event)}>
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      </form>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}

function signInProblem(error: unknown): string {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 401) return "That isn’t the password.";
  if (status === 404) {
    return "This site has no desk password yet. Add a secret called ADMIN_TOKEN to its Worker in Cloudflare, with at least 20 characters and no spaces.";
  }
  return failureMessage(error);
}
