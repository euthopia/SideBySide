import type { InviteDetails, RoomCredentials } from "@shared/room/protocol.ts";
import { useState } from "react";
import { LoadingScreen } from "../../ui/index.ts";
import { LiveRoom } from "./live/LiveRoom.tsx";
import { useLiveSession } from "./live/useLiveSession.ts";

interface LiveBoothProps {
  readonly credentials: RoomCredentials;
  /** The host's invitation, if this device has it. */
  readonly invite: InviteDetails | null;
  /** Who a guest is waiting for, known from the invitation they opened. */
  readonly hostName: string | null;
}

export default function LiveBooth(props: LiveBoothProps) {
  const [visit, setVisit] = useState(0);
  return (
    <ConnectedBooth key={visit} {...props} onReopen={() => setVisit((current) => current + 1)} />
  );
}

interface ConnectedBoothProps extends LiveBoothProps {
  readonly onReopen: () => void;
}

function ConnectedBooth({ onReopen, ...booth }: ConnectedBoothProps) {
  const session = useLiveSession(booth.credentials);
  if (!session) return <LoadingScreen title="Opening the booth" inBooth />;
  return <LiveRoom session={session} onReopen={onReopen} {...booth} />;
}
