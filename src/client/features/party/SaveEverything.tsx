import { Download } from "lucide-react";
import { useState } from "react";
import { detectInAppBrowser, IN_APP_BROWSER_NAMES } from "../../app/browser-handoff/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { type Album, type Contribution, isGone, type OrganisersParty } from "../../party/index.ts";
import { Button, InlineNotice } from "../../ui/index.ts";
import { download } from "../booth/deliver-files.ts";
import { countStrips } from "./words.ts";

interface SaveEverythingProps {
  readonly party: OrganisersParty;
  readonly album: Album;
}

/** All the strips and everything written with them, as one file. */
export function SaveEverything({ party, album }: SaveEverythingProps) {
  const { busy, problem, submit } = useSubmission();
  const [opened, setOpened] = useState(0);
  const inApp = detectInAppBrowser(navigator.userAgent);
  const count = party.contributions.length;

  const save = () =>
    void submit(async () => {
      setOpened(0);
      const [{ zipParty }, contributions] = await Promise.all([
        import("../../party/zip-party.ts"),
        Promise.all(
          party.contributions.map(async ({ id }) => {
            const contribution = await openIfThere(album, id);
            setOpened((done) => done + 1);
            return contribution;
          }),
        ),
      ]);
      download(
        await zipParty(
          party.title,
          contributions.filter((each) => each !== null),
        ),
      );
    });

  return (
    <div>
      <Button
        variant="secondary"
        busy={busy}
        icon={<Download size={20} strokeWidth={1.5} aria-hidden />}
        onClick={save}
      >
        {busy ? `Opening ${opened} of ${count}` : saveLabel(count)}
      </Button>
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      {inApp && (
        <p>
          {IN_APP_BROWSER_NAMES[inApp]} may not keep files. If nothing arrives, copy your own link
          below and open it in your phone’s browser.
        </p>
      )}
    </div>
  );
}

const saveLabel = (strips: number): string =>
  strips === 1 ? "Save the strip" : `Save all ${countStrips(strips)}`;

/** Null for one that its guest has just taken back. The rest are still worth saving. */
const openIfThere = (album: Album, id: string): Promise<Contribution | null> =>
  album.open(id).catch((error: unknown) => {
    if (isGone(error)) return null;
    throw error;
  });
