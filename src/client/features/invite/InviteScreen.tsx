import type { InviteCardId } from "@shared/booth/vocabulary.ts";
import { type SubmitEvent, useId, useState } from "react";
import { Link, useLocation } from "wouter";
import { createRoom, savedSeat, track } from "../../api/index.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import { chosenStyle, styleName } from "../../style/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button, Drapes, InlineNotice, Screen } from "../../ui/index.ts";
import { CardPicker } from "./CardPicker.tsx";
import { FirstNameField } from "./FirstNameField.tsx";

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
      {style && <p>Your strip starts as {styleName(style)}. You can both still change it.</p>}
      {hasHearts && (
        <p>
          Not free at the same time? <Link href="/heart">Finish a heart in turns</Link> instead. You
          take half now, and they have seven days to take theirs.
        </p>
      )}{" "}
      {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
    </Screen>
  );
}
