import { useCallback } from "react";
import { detectInAppBrowser } from "../../app/browser-handoff/index.ts";
import { useKeptFresh } from "../../app/hooks/index.ts";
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

interface OpenedHeart {
  readonly heart: LocatedHeart;
  readonly packet: PhotoPacket | null;
}

/** Only somebody waiting for the other half has news to look out for. */
const isSettled = ({ heart: { view } }: OpenedHeart): boolean =>
  view.role !== "sender" || (view.status !== "waiting" && view.status !== "claimed");

/** Whoever opens a heart, at whatever point it is. Nothing is accepted just by opening it. */
export default function HeartScreen({ heartId }: { readonly heartId: string }) {
  const { loaded, refresh } = useKeptFresh(
    useCallback(() => load(heartId), [heartId]),
    isSettled,
  );

  switch (loaded.kind) {
    case "loading":
      return <LoadingScreen title="Opening" />;
    case "failed":
      return (
        <Screen
          title="We couldn’t open this"
          back="/"
          actions={<Button onClick={refresh}>Try again</Button>}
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
      return <OpenHeart {...loaded.value} onAccepted={refresh} />;
  }
}

async function load(heartId: string): Promise<OpenedHeart | null> {
  const heart = await locateHeart(heartId, window.location.hash);
  if (!heart) return null;
  const { role, status } = heart.view;
  const hasPacket =
    (role === "recipient" && status === "claimed") || (role === "sender" && status === "answered");
  return { heart, packet: hasPacket ? await readPacket(heart.access) : null };
}

interface OpenHeartProps extends OpenedHeart {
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
          // Another app's own browser may drop a download without a word, so ours stays its seven days.
          if (detectInAppBrowser(navigator.userAgent)) return;
          // If this fails, the copy is still deleted when the seven days are up.
          void confirmSaved(access).catch(() => undefined);
          savedHearts.settle(access.id);
        }}
      />
    );
  }
  if (status === "waiting" || status === "claimed") {
    return (
      <SentHeart
        heart={savedHearts.find(access.id) ?? { ...access, expiresAt }}
        isNew={window.history.state?.isNew === true}
        status={status}
      />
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
