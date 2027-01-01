import { useState } from "react";
import { useLocation } from "wouter";
import { type HeartAccess, heartLink, returnHeart } from "../../heart/index.ts";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useConfirmUnload } from "../booth/hooks/useConfirmUnload.ts";
import { LeaveDialog } from "../booth/stages/LeaveDialog.tsx";
import { CheckHalf } from "./CheckHalf.tsx";
import { FinishedHeart } from "./FinishedHeart.tsx";
import { StillHalf } from "./StillHalf.tsx";
import { TakeHalf } from "./TakeHalf.tsx";
import { formatDeadline } from "./words.ts";

interface FinishHeartProps {
  readonly access: HeartAccess;
  readonly theirs: Blob;
  readonly partnerAgrees: boolean;
  readonly expiresAt: number;
}

/** The second half, lined up against the first. */
export function FinishHeart({ access, theirs, partnerAgrees, expiresAt }: FinishHeartProps) {
  const [, navigate] = useLocation();
  const [mine, setMine] = useState<Blob | null>(null);
  const [returned, setReturned] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const booth = useBoothEquipment({ cameraWanted: mine === null });
  useConfirmUnload(mine !== null && !returned);
  const other = <StillHalf photo={theirs} label="Their half" />;

  if (returned && mine) {
    return (
      <FinishedHeart
        left={theirs}
        right={mine}
        partnerAgrees={partnerAgrees}
        keepingNote="It’s on its way back to them. Save yours now, because you can’t open it here again."
      />
    );
  }

  const shared = { seat: "guest", other, onLeave: () => setLeaving(true) } as const;
  return (
    <>
      {mine ? (
        <CheckHalf
          {...shared}
          photo={mine}
          title="Two halves, one heart?"
          explanation="Both halves go back to them, locked, and nobody else can open them. We delete them once they’ve saved the picture, or after seven days."
          sendLabel="Send it back"
          onSend={async (mayShare) => {
            await returnHeart(access, { photos: [theirs, mine], mayShare });
            setReturned(true);
          }}
          onRetake={() => setMine(null)}
        />
      ) : (
        <TakeHalf
          {...shared}
          booth={booth}
          continueAt={heartLink(access)}
          note="Nobody else can see this. You’ll check it before it goes back."
          onTaken={setMine}
        />
      )}
      <LeaveDialog open={leaving} onStay={() => setLeaving(false)} onLeave={() => navigate("/")}>
        {`You can come back to this on this phone until ${formatDeadline(expiresAt)}. A half you haven’t sent is lost.`}
      </LeaveDialog>
    </>
  );
}
