import { useCallback, useMemo, useState } from "react";
import type { GuestParty } from "../../party/index.ts";
import { linkTo } from "../../sealed/index.ts";
import { createSoloSession } from "../../solo/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { type Occasion, SoloRoom } from "../solo/SoloRoom.tsx";
import { useSoloSession } from "../solo/useSoloSession.ts";
import { type Copy, GiveCopy, newCopy } from "./GiveCopy.tsx";

interface GuestBoothProps {
  readonly party: GuestParty;
  readonly onLeave: () => void;
}

/** The ordinary one-phone booth, set for a few people, with somebody waiting for a copy. */
export function GuestBooth({ party, onLeave }: GuestBoothProps) {
  const session = useSoloSession(
    useCallback(() => {
      const created = createSoloSession();
      created.setGroup(true);
      return created;
    }, []),
  );
  // Here and not beside the button, which goes away whenever somebody adds stickers or edits.
  const [copies, setCopies] = useState<Readonly<Record<string, Copy>>>({});
  const occasion = useMemo<Occasion>(
    () => ({
      continueAt: linkTo("party", party.access),
      onLeave,
      afterwards: (pictureId, strip) => (
        <GiveCopy
          party={party}
          strip={strip}
          copy={copies[pictureId] ?? newCopy()}
          onChange={(copy) => setCopies((current) => ({ ...current, [pictureId]: copy }))}
        />
      ),
    }),
    [party, onLeave, copies],
  );
  return session ? (
    <SoloRoom session={session} occasion={occasion} />
  ) : (
    <LoadingScreen title="Opening the booth" inBooth />
  );
}
