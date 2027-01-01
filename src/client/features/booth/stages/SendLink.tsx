import { Share } from "lucide-react";
import { Button, CopyButton } from "../../../ui/index.ts";

interface SendLinkProps {
  readonly link: string;
  /** Goes with the link in the share menu. */
  readonly text: string;
  readonly copyLabel: string;
}

/** Hands a link to one person: the phone's own share menu where there is one, and always a copy. */
export function SendLink({ link, text, copyLabel }: SendLinkProps) {
  const canOpenShareMenu = typeof navigator.share === "function";
  // Closing the share menu is not a failure, and the browser does not say what was chosen.
  const share = () => void navigator.share({ text, url: link }).catch(() => undefined);
  return (
    <>
      {canOpenShareMenu && (
        <Button icon={<Share size={20} strokeWidth={1.5} aria-hidden />} onClick={share}>
          Send the link
        </Button>
      )}
      <CopyButton
        text={link}
        label={copyLabel}
        variant={canOpenShareMenu ? "secondary" : "primary"}
      />
    </>
  );
}
