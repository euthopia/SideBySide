import { Share } from "lucide-react";
import { useState } from "react";
import { track } from "../../api/index.ts";
import { Button, Dialog } from "../../ui/index.ts";
import { canShareFiles, shareFiles } from "../booth/deliver-files.ts";
import { CaptionField, DEFAULT_SOLO_CAPTION } from "../booth/stages/CaptionField.tsx";

interface ShareAfterAskingProps {
  readonly label: string;
  readonly group: boolean;
  readonly files: readonly File[];
}

/** One person holds the phone, so they answer for everyone in the picture before it goes anywhere. */
export function ShareAfterAsking({ label, group, files }: ShareAfterAskingProps) {
  const [asking, setAsking] = useState(false);
  const [caption, setCaption] = useState(DEFAULT_SOLO_CAPTION);
  const [failed, setFailed] = useState(false);
  if (files.length > 0 && !canShareFiles(files)) return null;

  const share = async () => {
    const result = await shareFiles(files, caption);
    if (result === "opened") track({ name: "share_sheet_opened", mode: "solo" });
    setFailed(result === "failed");
    setAsking(false);
  };

  return (
    <>
      <Button
        variant="secondary"
        disabled={files.length === 0}
        icon={<Share size={20} strokeWidth={1.5} aria-hidden />}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
      {failed && (
        <p role="status">The share menu didn’t open. Save it, then share from your photos.</p>
      )}
      <Dialog
        open={asking}
        title="Before you share"
        onClose={() => setAsking(false)}
        actions={
          <>
            <Button onClick={() => void share()}>Everyone agrees</Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              Not yet
            </Button>
          </>
        }
      >
        <p>Everyone in the photo is happy for it to be shared.</p>
        {group && <p>If you haven’t asked the others, now is the time.</p>}
        <p>A copy can’t be taken back once it’s sent.</p>
        <CaptionField value={caption} onChange={setCaption} />
      </Dialog>
    </>
  );
}
