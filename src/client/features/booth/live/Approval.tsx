import { partnerOf, SEATS } from "@shared/booth/vocabulary.ts";
import { Check } from "lucide-react";
import type { LiveSession } from "../../../booth/contracts.ts";
import { Button } from "../../../ui/index.ts";
import styles from "./live.module.css";
import { partnerName, type SeatedRoom, slotPhotos } from "./room-view.ts";

interface ApprovalProps {
  readonly seated: SeatedRoom;
  readonly session: LiveSession;
}

/** Each person's yes to the strip exactly as it looks now. The second yes starts the printer. */
export function Approval({ seated, session }: ApprovalProps) {
  const { room, seat } = seated;
  const approved = room.approvals.includes(seat);
  const partnerApproved = room.approvals.includes(partnerOf(seat));
  const photos = slotPhotos(seated);
  const isComplete =
    photos.every((photo) => typeof photo === "object") &&
    room.slots.every(({ kept }) => kept?.delivered.length === SEATS.length);

  const approve = () =>
    session.send({
      type: "approve-composition",
      compositionRevision: room.compositionRevision,
    });

  return (
    <>
      <p className={styles.partner} role="status">
        {partnerApproved && <Check size={20} strokeWidth={1.5} aria-hidden />}
        {standingOf({
          name: partnerName(seated),
          lost: photos.indexOf("lost"),
          isComplete,
          approved,
          partnerApproved,
        })}
      </p>
      {approved ? (
        <Button
          variant="secondary"
          disabled
          icon={<Check size={20} strokeWidth={1.5} aria-hidden />}
        >
          You approved this
        </Button>
      ) : (
        <Button disabled={!isComplete} onClick={approve}>
          This looks good
        </Button>
      )}
    </>
  );
}

function standingOf(now: {
  name: string;
  /** The first photo that will never be complete here, or -1. */
  lost: number;
  isComplete: boolean;
  approved: boolean;
  partnerApproved: boolean;
}): string {
  if (now.lost >= 0) {
    return `Photo ${now.lost + 1} isn’t on this device. Go back and take it again, or carry on where you were before.`;
  }
  if (!now.isComplete) return "The last photos are still travelling between your phones.";
  if (now.partnerApproved) return `${now.name} approved this`;
  return now.approved
    ? `Waiting for ${now.name}. Any change asks you both again.`
    : "It prints once you both agree.";
}
