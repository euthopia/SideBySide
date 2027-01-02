import { MAX_CONTRIBUTIONS_EACH } from "@shared/party/protocol.ts";
import { MAX_NAME_LENGTH } from "@shared/room/protocol.ts";
import { Gift } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../api/index.ts";
import { failureMessage, useSubmission } from "../../app/hooks/index.ts";
import { type Contribution, type GuestParty, give, takeBack } from "../../party/index.ts";
import { newId } from "../../sealed/index.ts";
import { Button, Dialog, InlineNotice, TextArea, TextField } from "../../ui/index.ts";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";
import styles from "./party.module.css";
import { LONGEST_WISH } from "./words.ts";

/** What a guest has done about giving one strip away. */
export interface Copy {
  /** The same one for every try, so a lost answer never gives it twice. */
  readonly id: string;
  readonly words: Words;
  /** "sent" when no answer came back, so the host may or may not have it. */
  readonly status: "kept" | "sent" | "given";
}

type Words = Omit<Contribution, "strip">;

const NO_WORDS: Words = { from: "", wish: "", forEveryone: false };
/** What was taken back stays gone, so giving it after all takes a new id. */
export const newCopy = (words = NO_WORDS): Copy => ({ id: newId(), words, status: "kept" });

interface GiveCopyProps {
  readonly party: GuestParty;
  /** Null until it is drawn. */
  readonly strip: Blob | null;
  readonly copy: Copy;
  readonly onChange: (copy: Copy) => void;
}

/** Their own copy comes first, above this. Giving one away is a separate choice, and can be undone. */
export function GiveCopy({ party, strip, copy, onChange }: GiveCopyProps) {
  const { organiser } = party;
  const [asking, setAsking] = useState(false);

  if (copy.status === "given") {
    // Whether everybody may see it is asked afresh, because that may be why it was taken back.
    const again = () => onChange(newCopy({ ...copy.words, forEveryone: false }));
    return <Given party={party} copy={copy} onTakenBack={again} />;
  }
  if (!party.isOpen) return null;
  return (
    <section className={styles.give} aria-labelledby="give">
      <h2 id="give">Give {organiser} a copy</h2>
      <p>Only {organiser} can open it, unless you say everybody may see it.</p>
      <Button
        disabled={!strip}
        icon={<Gift size={20} strokeWidth={1.5} aria-hidden />}
        onClick={() => setAsking(true)}
      >
        Give a copy
      </Button>
      {asking && strip && (
        <GiveDialog
          party={party}
          strip={strip}
          copy={copy}
          onChange={onChange}
          onClose={() => setAsking(false)}
        />
      )}
    </section>
  );
}

interface GiveDialogProps extends GiveCopyProps {
  readonly strip: Blob;
  readonly onClose: () => void;
}

function GiveDialog({ party, strip, copy, onChange, onClose }: GiveDialogProps) {
  const { organiser } = party;
  const [from, setFrom] = useState(copy.words.from);
  const [wish, setWish] = useState(copy.words.wish);
  const [forEveryone, setForEveryone] = useState(copy.words.forEveryone);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const close = () => !busy && onClose();

  const send = async () => {
    const words = { from: from.trim(), wish: wish.trim(), forEveryone };
    setBusy(true);
    setProblem(null);
    try {
      const sending = await withWords(party, copy, words);
      onChange({ ...sending, status: "sent" });
      await give(party, { strip, ...words }, sending.id);
      onChange({ ...sending, status: "given" });
      onClose();
    } catch (error) {
      setProblem(refusalOf(error, organiser));
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      title={`For ${organiser}`}
      onClose={close}
      actions={
        <>
          <Button busy={busy} onClick={() => void send()}>
            Everyone agrees, give it
          </Button>
          <Button variant="secondary" disabled={busy} onClick={close}>
            Not yet
          </Button>
        </>
      }
    >
      <p>
        Everyone in the photos is happy for {organiser} to have them
        {forEveryone && ", and for everybody in the room to see them"}.
      </p>
      <TextField
        label="Who it’s from"
        hint="Leave it out if you like."
        value={from}
        maxLength={MAX_NAME_LENGTH}
        autoCapitalize="words"
        onChange={(event) => setFrom(event.currentTarget.value)}
      />
      <TextArea
        label={`A few words for ${organiser}`}
        value={wish}
        rows={3}
        maxLength={LONGEST_WISH}
        onChange={(event) => setWish(event.currentTarget.value)}
      />
      <SwitchRow
        label="Show it on the big screen"
        hint="If there’s one at the party, everybody in the room sees your strip and your words."
        checked={forEveryone}
        onChange={setForEveryone}
      />
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Dialog>
  );
}

/** A try that may have arrived keeps its words, so new words have to take its place. */
async function withWords(party: GuestParty, copy: Copy, words: Words): Promise<Copy> {
  const isSame =
    copy.words.from === words.from &&
    copy.words.wish === words.wish &&
    copy.words.forEveryone === words.forEveryone;
  if (copy.status !== "sent" || isSame) return { ...copy, words };
  await takeBack(party, copy.id);
  return newCopy(words);
}

interface GivenProps {
  readonly party: GuestParty;
  readonly copy: Copy;
  readonly onTakenBack: () => void;
}

function Given({ party, copy, onTakenBack }: GivenProps) {
  const { busy, problem, submit } = useSubmission();
  const withdraw = () =>
    void submit(async () => {
      await takeBack(party, copy.id);
      onTakenBack();
    });
  return (
    <section className={styles.give} aria-labelledby="given">
      <h2 id="given">Your strip is with {party.organiser}</h2>
      <p role="status">
        Save your own too, because it’s only on this page. You can take this one back any time.
      </p>
      <Button variant="secondary" busy={busy} onClick={withdraw}>
        Take it back
      </Button>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </section>
  );
}

/** Why the party said no, in words that say what to do about it. */
function refusalOf(error: unknown, organiser: string): string {
  if (!(error instanceof ApiError)) return failureMessage(error);
  switch (error.status) {
    case 403:
      return `No more strips for ${organiser}, but yours is still here to save.`;
    case 404:
      return "This party has ended. Your strip is still here to save.";
    case 409:
      return `There’s no room for another one. Each phone can give ${MAX_CONTRIBUTIONS_EACH}, and you can take one back to make room.`;
    default:
      return failureMessage(error);
  }
}
