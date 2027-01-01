import type { InviteDetails, RoomCredentials } from "@shared/room/protocol.ts";
import { useState } from "react";
import { Screen } from "../../ui/index.ts";
import { LiveRoom } from "./live/LiveRoom.tsx";
import { useLiveSession } from "./live/useLiveSession.ts";

interface LiveBoothProps {
  readonly credentials: RoomCredentials;
  /** The host's invitation, if this device has it. */
  readonly invite: InviteDetails | null;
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

function ConnectedBooth({ credentials, invite, onReopen }: ConnectedBoothProps) {
  const session = useLiveSession(credentials);
  if (!session) return <Screen title="Opening the booth" />;
  return (
    <LiveRoom session={session} credentials={credentials} invite={invite} onReopen={onReopen} />
  );
}
