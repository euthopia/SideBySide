import type { HeartStatus } from "@shared/heart/protocol.ts";
import { Share } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { useSubmission } from "../../app/hooks/index.ts";
import { endHeart, heartLink, type SavedHeart } from "../../heart/index.ts";
import { Button, CopyButton, Dialog, InlineNotice, Screen } from "../../ui/index.ts";
import { HeartTicket } from "./HeartTicket.tsx";
import styles from "./heart.module.css";
import { formatDeadline, INVITATION } from "./words.ts";

interface SentHeartProps {
  readonly heart: SavedHeart;
  readonly status: Extract<HeartStatus, "waiting" | "claimed">;
  /** Just made, rather than come back to. */
  readonly isNew?: boolean;
}

/** The first half is on its way. Everything needed to send it, come back to it or take it back. */
export function SentHeart({ heart, status, isNew = false }: SentHeartProps) {
  const { claimKey, expiresAt } = heart;
  const isAccepted = status === "claimed";
  return (
    <Screen
      title={isAccepted ? "They’re on their half" : isNew ? "Send them the link" : "Still waiting"}
      back="/"
      figure={<HeartTicket />}
      actions={
        <>
          {!isAccepted && claimKey && <SendLink link={heartLink({ ...heart, key: claimKey })} />}
          <TakeBack heart={heart} />
        </>
      }
    >
      <p>
        {isAccepted
          ? "Someone has accepted your link, so it no longer works for anyone else."
          : "Send it to one person. It works for the first one who accepts."}{" "}
        They have until {formatDeadline(expiresAt)}.
      </p>
      <div className={styles.section}>
        <p>
          Come back here to see the finished picture. This phone will remember. To open it somewhere
          else, keep your own link and don’t pass it on.
        </p>
        <CopyButton text={heartLink(heart)} label="Copy my own link" variant="quiet" />
      </div>
    </Screen>
  );
}

function SendLink({ link }: { readonly link: string }) {
  const canOpenShareMenu = typeof navigator.share === "function";
  // Closing the share menu is not a failure, and the browser does not say what was chosen.
  const share = () => void navigator.share({ text: INVITATION, url: link }).catch(() => undefined);
  return (
    <>
      {canOpenShareMenu && (
        <Button icon={<Share size={20} strokeWidth={1.5} aria-hidden />} onClick={share}>
          Send the link
        </Button>
      )}
      <CopyButton
        text={link}
        label="Copy link for them"
        variant={canOpenShareMenu ? "secondary" : "primary"}
      />
    </>
  );
}

function TakeBack({ heart }: { readonly heart: SavedHeart }) {
  const [, navigate] = useLocation();
  const [asking, setAsking] = useState(false);
  const { busy, problem, submit } = useSubmission();
  const takeBack = () =>
    void submit(async () => {
      await endHeart(heart);
      navigate("/");
    });

  return (
    <>
      <Button variant="quiet" onClick={() => setAsking(true)}>
        Take it back
      </Button>
      <Dialog
        open={asking}
        title="Take your half back?"
        onClose={() => setAsking(false)}
        actions={
          <>
            <Button busy={busy} onClick={takeBack}>
              Take it back
            </Button>
            <Button variant="secondary" onClick={() => setAsking(false)}>
              Leave it
            </Button>
          </>
        }
      >
        <p>The link stops working and we delete your photo now. This can’t be undone.</p>
        {problem && <InlineNotice tone="problem">{problem}</InlineNotice>}
      </Dialog>
    </>
  );
}
