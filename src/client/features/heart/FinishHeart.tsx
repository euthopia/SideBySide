import { useState } from "react";
import { useLocation } from "wouter";
import { formatDeadline } from "../../app/deadline.ts";
import { returnHeart } from "../../heart/index.ts";
import { type Access, linkTo } from "../../sealed/index.ts";
import { CheckHalf } from "../booth/halves/CheckHalf.tsx";
import { StillHalf } from "../booth/halves/StillHalf.tsx";
import { TakeHalf } from "../booth/halves/TakeHalf.tsx";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useConfirmLeaving } from "../booth/hooks/useConfirmLeaving.ts";
import { LeaveDialog } from "../booth/stages/LeaveDialog.tsx";
import { FinishedHeart } from "./FinishedHeart.tsx";
import { HEART_POSE } from "./words.ts";

interface FinishHeartProps {
  readonly access: Access;
  readonly theirs: Blob;
  readonly partnerAgrees: boolean;
  readonly expiresAt: number;
}

/** The second half, lined up against the first. */
export function FinishHeart({ access, theirs, partnerAgrees, expiresAt }: FinishHeartProps) {
  const [, navigate] = useLocation();
  const [mine, setMine] = useState<Blob | null>(null);
  const [returned, setReturned] = useState(false);
  const [isSaved, setSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const booth = useBoothEquipment({ cameraWanted: mine === null });
  // Once it has been sent back, the finished picture exists on this page and nowhere else they can reach.
  useConfirmLeaving(mine !== null && !isSaved, () => setLeaving(true));
  const other = <StillHalf photo={theirs} label="Their half" />;

  if (returned && mine) {
    return (
      <>
        <FinishedHeart
          heartId={access.id}
          left={theirs}
          right={mine}
          partnerAgrees={partnerAgrees}
          keepingNote="It’s on its way back to them. Save yours now, because you can’t open it here again."
          onSaved={() => setSaved(true)}
          onLeave={isSaved ? undefined : () => setLeaving(true)}
        />
        <LeaveDialog open={leaving} onStay={() => setLeaving(false)} onLeave={() => navigate("/")}>
          You haven’t saved the picture, and you can’t open it here again.
        </LeaveDialog>
      </>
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
          promptId={HEART_POSE}
          {...shared}
          booth={booth}
          continueAt={linkTo("heart", access)}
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
