import type { Day } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import type { DuoSeat } from "@shared/days/protocol.ts";
import { useState } from "react";
import { track } from "../../api/index.ts";
import { addHalf, type Duo, savedDuos } from "../../days/index.ts";
import { linkTo } from "../../sealed/index.ts";
import { CheckHalf } from "../booth/halves/CheckHalf.tsx";
import { TakeHalf } from "../booth/halves/TakeHalf.tsx";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useConfirmLeaving } from "../booth/hooks/useConfirmLeaving.ts";
import { HalfMessage } from "../booth/stages/Viewfinder.tsx";

/** Sharp at the size a strip prints it, and small enough to keep many days of. */
const HALF_HEIGHT = 720;

interface AddHalfProps {
  readonly duo: Duo;
  readonly seat: DuoSeat;
  readonly day: Day;
  readonly onAdded: () => void;
  readonly onLeave: () => void;
}

/** This person's half of a day. The other half stays hidden, even if it is already in. */
export function AddHalf({ duo, seat, day, onAdded, onLeave }: AddHalfProps) {
  const { access, days } = duo;
  const partnerName = duo.partnerName ?? "They";
  const [photo, setPhoto] = useState<Blob | null>(null);
  const booth = useBoothEquipment({ cameraWanted: photo === null });
  useConfirmLeaving(photo !== null, () => setPhoto(null));

  const isTheirsIn = days.some(
    (entry) => entry.day === day && (seat === "left" ? entry.right : entry.left),
  );
  const shared = { seat: seat === "left" ? "host" : "guest", onLeave } as const;

  if (!photo) {
    return (
      <TakeHalf
        {...shared}
        promptId={poseOf(day)}
        height={HALF_HEIGHT}
        booth={booth}
        other={<HalfMessage>{null}</HalfMessage>}
        continueAt={linkTo("days", access)}
        note={
          isTheirsIn
            ? `${partnerName} has done theirs. You’ll see it as soon as yours is in.`
            : "Nobody sees this until you’ve checked it."
        }
        onTaken={setPhoto}
      />
    );
  }
  return (
    <CheckHalf
      {...shared}
      photo={photo}
      other={<HalfMessage>{isTheirsIn ? "Theirs is ready" : "Theirs goes here"}</HalfMessage>}
      title="Happy with your half?"
      explanation="It’s locked before it leaves this phone. We keep it for 40 days so you can both come back to it, and we can’t open it."
      sendLabel={isTheirsIn ? "Add it and see both" : "Add it to the day"}
      mayShareAtFirst={savedDuos.find(access.id)?.mayShare ?? false}
      onSend={async (mayShare) => {
        await addHalf(access, day, photo, mayShare);
        track({ name: isTheirsIn ? "day_finished" : "day_half_added", mode: "none" });
        onAdded();
      }}
      onRetake={() => setPhoto(null)}
    />
  );
}
