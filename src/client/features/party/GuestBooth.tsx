import { dateOf } from "@shared/days/calendar.ts";
import { useCallback, useMemo, useState } from "react";
import type { DrawnDares, Style } from "../../booth/contracts.ts";
import type { GuestParty } from "../../party/index.ts";
import { linkTo } from "../../sealed/index.ts";
import { createSoloSession } from "../../solo/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { formatPrintDate } from "../booth/print-date.ts";
import { type Occasion, SoloRoom } from "../solo/SoloRoom.tsx";
import { useSoloSession } from "../solo/useSoloSession.ts";
import { type Copy, GiveCopy, newCopy } from "./GiveCopy.tsx";

interface GuestBoothProps {
  readonly party: GuestParty;
  /** Given when somebody would sooner play than pose. */
  readonly dares: DrawnDares | null;
  readonly onLeave: () => void;
}

/** The ordinary one-phone booth, set for a few people, with somebody waiting for a copy. */
export function GuestBooth({ party, dares, onLeave }: GuestBoothProps) {
  const session = useSoloSession(
    useCallback(() => {
      const created = createSoloSession({ style: styleOf(party), dares: dares ?? undefined });
      if (!dares) created.setGroup(true);
      return created;
    }, [party, dares]),
  );
  // Here and not beside the button, which goes away whenever somebody adds stickers or edits.
  const [copies, setCopies] = useState<Readonly<Record<string, Copy>>>({});
  const occasion = useMemo<Occasion>(
    () => ({
      continueAt: linkTo("party", party.access),
      onLeave,
      caption: captionOf(party),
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

const styleOf = ({ paper }: GuestParty): Style | undefined =>
  paper ? { frame: paper, film: "original" } : undefined;

/** The names, and the day they will remember, whenever the photos are taken. */
const captionOf = ({ title, day }: GuestParty) => ({
  title,
  date: formatPrintDate(day ? dateOf(day) : new Date()),
});
