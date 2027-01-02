import { useEffect, useState } from "react";
import { failureMessage } from "../../app/hooks/index.ts";
import {
  confirmSaved,
  type LocatedHeart,
  locateHeart,
  readPacket,
  savedHearts,
} from "../../heart/index.ts";
import type { PhotoPacket } from "../../sealed/index.ts";
import { Button, ButtonLink, InlineNotice, LoadingScreen, Screen } from "../../ui/index.ts";
import { BlankTicket } from "../invite/InviteTicket.tsx";
import { FinishedHeart } from "./FinishedHeart.tsx";
import { FinishHeart } from "./FinishHeart.tsx";
import { ReceivedHeart } from "./ReceivedHeart.tsx";
import { SentHeart } from "./SentHeart.tsx";

type Loaded =
  | { readonly kind: "loading" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "gone" }
  | { readonly kind: "found"; readonly heart: LocatedHeart; readonly packet: PhotoPacket | null };

/** Whoever opens a heart, at whatever point it is. Nothing is accepted just by opening it. */
export default function HeartScreen({ heartId }: { readonly heartId: string }) {
  const [loaded, setLoaded] = useState<Loaded>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const reload = () => setAttempt((current) => current + 1);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new attempt asks again.
  useEffect(() => {
    let closed = false;
    setLoaded({ kind: "loading" });
    load(heartId).then(
      (next) => !closed && setLoaded(next),
      (error: unknown) => !closed && setLoaded({ kind: "failed", message: failureMessage(error) }),
    );
    return () => {
      closed = true;
    };
  }, [heartId, attempt]);

  switch (loaded.kind) {
    case "loading":
      return <LoadingScreen title="Opening" />;
    case "failed":
      return (
        <Screen
          title="We couldn’t open this"
          back="/"
          actions={<Button onClick={reload}>Try again</Button>}
        >
          <InlineNotice tone="problem">{loaded.message}</InlineNotice>
        </Screen>
      );
    case "gone":
      return (
        <ClosedHeart title="This half-heart isn’t here any more">
          It may have been taken back or declined, or its seven days may be up. If you copied the
          link, check that all of it came across.
        </ClosedHeart>
      );
    case "found":
      return <OpenHeart {...loaded} onAccepted={reload} />;
  }
}

async function load(heartId: string): Promise<Loaded> {
  const heart = await locateHeart(heartId, window.location.hash);
  if (!heart) return { kind: "gone" };
  const { role, status } = heart.view;
  const hasPacket =
    (role === "recipient" && status === "claimed") || (role === "sender" && status === "answered");
  return { kind: "found", heart, packet: hasPacket ? await readPacket(heart.access) : null };
}

interface OpenHeartProps {
  readonly heart: LocatedHeart;
  readonly packet: PhotoPacket | null;
  readonly onAccepted: () => void;
}

function OpenHeart({ heart, packet, onAccepted }: OpenHeartProps) {
  const { access, view } = heart;
  const { role, status, expiresAt } = view;
  const [first, second] = packet?.photos ?? [];

  if (role === "invited") {
    return status === "waiting" ? (
      <ReceivedHeart access={access} expiresAt={expiresAt} onAccepted={onAccepted} />
    ) : (
      <ClosedHeart title="Someone has already accepted this">
        A half-heart is for one person, so its link works once. If that was you, open it again in
        the browser you used then.
      </ClosedHeart>
    );
  }
  if (role === "recipient") {
    return packet && first ? (
      <FinishHeart
        access={access}
        theirs={first}
        partnerAgrees={packet.mayShare}
        expiresAt={expiresAt}
      />
    ) : (
      <ClosedHeart title="You’ve sent your half back">
        The finished picture is with the person who started it. We don’t keep a copy for you, so ask
        them if you didn’t save yours.
      </ClosedHeart>
    );
  }
  if (packet && first && second) {
    return (
      <FinishedHeart
        heartId={access.id}
        left={first}
        right={second}
        partnerAgrees={packet.mayShare}
        keepingNote="We delete our copy as soon as you save yours."
        onSaved={() => {
          // If this fails, the copy is still deleted when the seven days are up.
          void confirmSaved(access).catch(() => undefined);
          savedHearts.settle(access.id);
        }}
      />
    );
  }
  if (status === "waiting" || status === "claimed") {
    return (
      <SentHeart heart={savedHearts.find(access.id) ?? { ...access, expiresAt }} status={status} />
    );
  }
  return (
    <ClosedHeart title="You’ve already saved this one">
      We deleted our copy when you did. Look for it in your photos or downloads.
    </ClosedHeart>
  );
}

function ClosedHeart({ title, children }: { readonly title: string; readonly children: string }) {
  return (
    <Screen
      title={title}
      back="/"
      figure={<BlankTicket />}
      actions={<ButtonLink to="/heart">Start a new one</ButtonLink>}
    >
      <p>{children}</p>
    </Screen>
  );
}
