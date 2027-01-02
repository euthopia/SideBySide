import type { ContributionEntry } from "@shared/party/protocol.ts";
import { Download } from "lucide-react";
import { useState } from "react";
import { useSubmission } from "../../app/hooks/index.ts";
import { type Album, type OrganisersParty, removeContribution } from "../../party/index.ts";
import { Button, Dialog, InlineNotice } from "../../ui/index.ts";
import { type SaveAttempt, saveFiles } from "../booth/deliver-files.ts";
import { useObjectUrl } from "../booth/hooks/useObjectUrl.ts";
import styles from "./party.module.css";
import { useFromAlbum } from "./useFromAlbum.ts";

interface OpenedStripProps {
  readonly party: OrganisersParty;
  readonly album: Album;
  readonly entry: ContributionEntry;
  readonly onClose: () => void;
  readonly onRemoved: () => void;
}

/** One guest's strip and what they wrote with it. */
export function OpenedStrip({ party, album, entry, onClose, onRemoved }: OpenedStripProps) {
  const { found: contribution, failed, retry } = useFromAlbum(album.open, entry.id, true);
  const url = useObjectUrl(contribution?.strip ?? null);
  const [removing, setRemoving] = useState(false);
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);
  if (removing) {
    return <RemoveStrip party={party} entry={entry} onClose={onClose} onRemoved={onRemoved} />;
  }

  const save = async ({ strip }: { readonly strip: Blob }) =>
    setAttempt(await saveFiles([new File([strip], "party-strip.jpg", { type: "image/jpeg" })]));
  return (
    <Dialog
      open
      title={contribution?.from ? `From ${contribution.from}` : "A strip for you"}
      onClose={onClose}
      actions={
        <>
          <Button
            disabled={!contribution}
            icon={<Download size={20} strokeWidth={1.5} aria-hidden />}
            onClick={() => contribution && void save(contribution)}
          >
            Save strip
          </Button>
          <Button variant="quiet" onClick={() => setRemoving(true)}>
            Remove it
          </Button>
        </>
      }
    >
      {contribution?.wish && <p className={styles.wish}>{contribution.wish}</p>}
      {url && <img className={styles.opened} src={url} alt="The strip they gave you" />}
      {!contribution && !failed && <p role="status">Opening</p>}
      {failed && (
        <>
          <InlineNotice tone="problem">We couldn’t open this strip.</InlineNotice>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </>
      )}
      {attempt === "failed" && (
        <InlineNotice tone="problem">
          That didn’t save. Press and hold the strip instead.
        </InlineNotice>
      )}
    </Dialog>
  );
}

type RemoveStripProps = Omit<OpenedStripProps, "album">;

function RemoveStrip({ party, entry, onClose, onRemoved }: RemoveStripProps) {
  const { busy, problem, submit } = useSubmission();
  const fromSamePhone = party.contributions.filter(
    ({ contributor }) => contributor === entry.contributor,
  );
  const remove = (entries: readonly ContributionEntry[]) =>
    void submit(async () => {
      for (const { id } of entries) await removeContribution(party, id);
      onRemoved();
    });
  const close = () => !busy && onClose();
  return (
    <Dialog
      open
      title="Remove this strip?"
      onClose={close}
      actions={
        <>
          <Button busy={busy} onClick={() => remove([entry])}>
            Remove it
          </Button>
          {fromSamePhone.length > 1 && (
            <Button variant="secondary" disabled={busy} onClick={() => remove(fromSamePhone)}>
              Remove all {fromSamePhone.length} from this phone
            </Button>
          )}
          <Button variant="quiet" disabled={busy} onClick={close}>
            Keep it
          </Button>
        </>
      }
    >
      <p>We delete our copy now, and this can’t be undone. The guest still has their own.</p>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Dialog>
  );
}
