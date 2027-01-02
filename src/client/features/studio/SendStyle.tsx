import { Share } from "lucide-react";
import type { Style } from "../../booth/contracts.ts";
import { linkToStyle, styleName } from "../../style/index.ts";
import { Button, CopyButton } from "../../ui/index.ts";

interface SendStyleProps {
  readonly style: Style;
  readonly variant?: "secondary" | "quiet";
}

/** Passes on the look without the photos. */
export function SendStyle({ style, variant = "secondary" }: SendStyleProps) {
  const url = linkToStyle(style);
  const text = `Shot with Side by Side. ${styleName(style)}. Try it with your own photos:`;
  if (typeof navigator.share !== "function") {
    return <CopyButton text={url} label="Copy a link to this style" variant={variant} />;
  }
  return (
    <Button
      variant={variant}
      icon={<Share size={20} strokeWidth={1.5} aria-hidden />}
      // Closing the menu is not a failure.
      onClick={() => void navigator.share({ text, url }).catch(() => undefined)}
    >
      Share this style
    </Button>
  );
}
