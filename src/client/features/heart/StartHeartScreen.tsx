import { useState } from "react";
import { useLocation } from "wouter";
import { startHeart } from "../../heart/index.ts";
import { RestingScreen, useIsOn } from "../../switches/index.ts";
import { CheckHalf } from "../booth/halves/CheckHalf.tsx";
import { TakeHalf } from "../booth/halves/TakeHalf.tsx";
import { useBoothEquipment } from "../booth/hooks/useBoothEquipment.ts";
import { useConfirmLeaving } from "../booth/hooks/useConfirmLeaving.ts";
import { EmptyHalf } from "./EmptyHalf.tsx";
import { HEART_POSE } from "./words.ts";

export default function StartHeartScreen() {
  return useIsOn("hearts") ? <StartHeart /> : <RestingScreen what="Finish My Heart" />;
}

/** Takes the first half and sends it off. */
function StartHeart() {
  const [, navigate] = useLocation();
  const [photo, setPhoto] = useState<Blob | null>(null);
  const booth = useBoothEquipment({ cameraWanted: photo === null });
  const leave = () => navigate("/");
  useConfirmLeaving(photo !== null, () => setPhoto(null));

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
      onSend={async (mayShare) => {
        const { id } = await startHeart({ photos: [photo], mayShare });
        // Its own page looks out for the other half, however long this one stays open.
        navigate(`/heart/${id}`, { replace: true, state: { isNew: true } });
      }}
      onRetake={() => setPhoto(null)}
      onLeave={leave}
    />
  );
}
