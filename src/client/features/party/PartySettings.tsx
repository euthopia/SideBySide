import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { useSubmission } from "../../app/hooks/index.ts";
import { CarryOnByPhone } from "../../app/phone-handoff/index.ts";
import { endParty, type OrganisersParty, organiserLink, setDoor } from "../../party/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button, ButtonLink, Dialog, IconButton, InlineNotice } from "../../ui/index.ts";
import { ReportLink } from "../booth/live/ReportLink.tsx";
import styles from "./party.module.css";
import { PLAN_ANOTHER } from "./words.ts";

interface PartySettingsProps {
  readonly party: OrganisersParty;
  readonly onChanged: () => void;
}

/** Everything about the party that is not the sign or the strips. */
export function PartySettings({ party, onChanged }: PartySettingsProps) {
  const [open, setOpen] = useState(false);
  const canPlan = useIsOn("parties");
  return (
    <>
      <IconButton
        label="Settings"
        icon={<SlidersHorizontal size={22} strokeWidth={1.5} aria-hidden />}
        onClick={() => setOpen(true)}
      />
      <Dialog open={open} title="Settings" onClose={() => setOpen(false)}>
        <div className={styles.section}>
          <DoorButton party={party} onChanged={onChanged} />
          <CarryOnByPhone
            url={organiserLink(party)}
            label="Open my side on another phone"
            variant="secondary"
          />
          {canPlan && (
            <ButtonLink to={`/party${PLAN_ANOTHER}`} variant="secondary">
              Plan another party
            </ButtonLink>
          )}
          <EndParty party={party} />
          <ReportLink inviteKey={`party:${party.access.id}`} />
        </div>
      </Dialog>
    </>
  );
}

function DoorButton({ party, onChanged }: PartySettingsProps) {
  const { busy, problem, submit } = useSubmission();
  // Two days after the party it has closed by itself, and nobody can open it again.
  if (Date.now() >= party.closesAt) return null;
  const change = () =>
    void submit(async () => {
      await setDoor(party, !party.isOpen);
      onChanged();
    });
  return (
    <>
      <Button variant="secondary" busy={busy} onClick={change}>
        {party.isOpen ? "Stop taking strips" : "Take strips again"}
      </Button>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </>
  );
}

function EndParty({ party }: { readonly party: OrganisersParty }) {
  const [, navigate] = useLocation();
  const [asking, setAsking] = useState(false);
  const { busy, problem, submit } = useSubmission();
  const end = () =>
    void submit(async () => {
      await endParty(party);
      navigate("/");
    });
  return (
    <>
      <Button variant="quiet" onClick={() => setAsking(true)}>
        Delete this party
      </Button>
      <Dialog
        open={asking}
        title="Delete the whole party?"
        onClose={() => setAsking(false)}
        actions={
          <>
            <Button busy={busy} onClick={end}>
              Delete it
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => setAsking(false)}>
              Keep it
            </Button>
          </>
        }
      >
        <p>
          The code on the sign stops working, and we delete every strip and wish now. This can’t be
          undone. Save what you want to keep first.
        </p>
        {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      </Dialog>
    </>
  );
}
