import { Share } from "lucide-react";
import type { Style } from "../../booth/contracts.ts";
import { linkToStyle } from "../../style/index.ts";
import { Button, CopyButton } from "../../ui/index.ts";
import { styleMessage } from "./style-message.ts";

/** Passes on the look without the photos. */
export function SendStyle({ style }: { readonly style: Style }) {
  const url = linkToStyle(style);
  if (typeof navigator.share !== "function") {
    return <CopyButton text={url} label="Copy a link to this look" variant="quiet" />;
  }
  return (
    <Button
      variant="quiet"
      icon={<Share size={20} strokeWidth={1.5} aria-hidden />}
      // Closing the menu is not a failure.
      onClick={() =>
        void navigator.share({ text: styleMessage(style), url }).catch(() => undefined)
      }
    >
      Share this look
    </Button>
  );
}
