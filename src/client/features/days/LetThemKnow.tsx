import { MessageCircle } from "lucide-react";
import type { Access } from "../../sealed/index.ts";
import { Button, CopyButton } from "../../ui/index.ts";

interface LetThemKnowProps {
  readonly access: Access;
  readonly partnerName: string;
}

/** A nudge in their own words and their own chat. The link carries no secret: their phone knows it. */
export function LetThemKnow({ access, partnerName }: LetThemKnowProps) {
  const url = `${window.location.origin}/days/${access.id}`;
  const text = "My half of today is in. Yours?";
  if (typeof navigator.share !== "function") {
    return <CopyButton text={`${text} ${url}`} label={`Copy a note for ${partnerName}`} />;
  }
  return (
    <Button
      variant="secondary"
      icon={<MessageCircle size={20} strokeWidth={1.5} aria-hidden />}
      onClick={() => void navigator.share({ text, url }).catch(() => undefined)}
    >
      Let {partnerName} know
    </Button>
  );
}
