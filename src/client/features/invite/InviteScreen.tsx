import type { InviteCardId } from "@shared/booth/vocabulary.ts";
import { Film } from "lucide-react";
import { type SubmitEvent, useId, useState } from "react";
import { Link, useLocation } from "wouter";
import { createRoom, savedSeat, track } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { chosenStyle, styleName } from "../../style/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button, Drapes, InlineNotice, Screen } from "../../ui/index.ts";
import { CardPicker } from "./CardPicker.tsx";
import { FirstNameField } from "./FirstNameField.tsx";
import styles from "./InviteScreen.module.css";

export default function InviteScreen() {
  const [, navigate] = useLocation();
  const formId = useId();
  const [style] = useState(chosenStyle.get);
  const hasHearts = useIsOn("hearts");
  const [card, setCard] = useState<InviteCardId>("classic");
  const [name, setName] = useState("");
  const [nameMissing, setNameMissing] = useState(false);
  const { busy, problem, submit } = useSubmission();

  const createInvitation = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hostName = name.trim();
    setNameMissing(!hostName);
    if (!hostName) {
      event.currentTarget.querySelector("input")?.focus();
      return;
    }

    submit(async () => {
      const { roomId, seatKey, ...invite } = await createRoom({ hostName, card, ...style });
      savedSeat.save({ roomId, seatKey, role: "host", expiresAt: invite.expiresAt, invite });
      track({ name: "invite_created", mode: "live" });
      navigate("/booth");
    });
  };

  return (
    <Screen
      title="Write an invitation"
      back="/"
      figure={
        <>
          <Drapes />
          <CardPicker value={card} from={name.trim()} onChange={setCard} />
        </>
      }
      actions={
        <Button type="submit" form={formId} busy={busy}>
          Create invitation
        </Button>
      }
    >
      <form id={formId} onSubmit={createInvitation} noValidate>
        <FirstNameField
          value={name}
          hint="It goes on the ticket."
          missing={nameMissing}
          onChange={setName}
        />
      </form>
      {style && (
        <p className={styles.look}>
          <Film size={20} strokeWidth={1.5} aria-hidden />
          <span>{styleName(style)}</span>
          <Link href="/studio">Change</Link>
        </p>
      )}
      <p className={styles.soft}>You’ll check your camera before anyone can see you.</p>
      {hasHearts && (
        <p className={styles.soft}>
          Different schedules? <Link href="/heart">Take turns instead</Link>
        </p>
      )}{" "}
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}
