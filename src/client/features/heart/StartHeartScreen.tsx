import { useState } from "react";
import { useLocation } from "wouter";
import { type SavedHeart, startHeart } from "../../heart/index.ts";
import { RestingScreen, useIsOn } from "../../switches/index.ts";
import { CheckHalf } from "../booth/halves/CheckHalf.tsx";
import { TakeHalf } from "../booth/halves/TakeHalf.tsx";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useConfirmUnload } from "../booth/hooks/useConfirmUnload.ts";
import { EmptyHalf } from "./EmptyHalf.tsx";
import { SentHeart } from "./SentHeart.tsx";
import { HEART_POSE } from "./words.ts";

export default function StartHeartScreen() {
  return useIsOn("hearts") ? <StartHeart /> : <RestingScreen what="Finish My Heart" />;
}

/** Takes the first half and sends it off. */
function StartHeart() {
  const [, navigate] = useLocation();
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [sent, setSent] = useState<SavedHeart | null>(null);
  const booth = useBoothEquipment({ cameraWanted: photo === null });
  const leave = () => navigate("/");
  useConfirmUnload(photo !== null && sent === null);

  if (sent) return <SentHeart heart={sent} isNew status="waiting" />;
  if (!photo) {
    return (
      <TakeHalf
        promptId={HEART_POSE}
        seat="host"
        booth={booth}
        other={<EmptyHalf outlined={booth.preferences.guide} />}
        continueAt="/heart"
        note="Only you can see this. You’ll check it before it goes anywhere."
        onTaken={setPhoto}
        onLeave={leave}
      />
    );
  }
  return (
    <CheckHalf
      seat="host"
      photo={photo}
      other={<EmptyHalf outlined={false} />}
      title="Happy with your half?"
      explanation="It’s locked before it leaves this phone. Only the first person who accepts your link can open it, and we delete it after seven days."
      sendLabel="Make the link"
      onSend={async (mayShare) => setSent(await startHeart({ photos: [photo], mayShare }))}
      onRetake={() => setPhoto(null)}
      onLeave={leave}
    />
  );
}
