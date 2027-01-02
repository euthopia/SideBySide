import { Check, Palette } from "lucide-react";
import { useState } from "react";
import type { Style } from "../../booth/contracts.ts";
import { linkToStyle } from "../../style/index.ts";
import { Tool } from "../booth/stages/Dock.tsx";
import { styleMessage } from "./style-message.ts";

const ICON = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

const LABELS = { copied: "Link copied", refused: "Not copied" } as const;

/** Passes on the look without the photos, from a row of tools. */
export function SendStyleTool({ style }: { readonly style: Style }) {
  const [outcome, setOutcome] = useState<"copied" | "refused" | null>(null);
  const url = linkToStyle(style);
  const send = async () => {
    if (typeof navigator.share === "function") {
      // Closing the menu is not a failure.
      await navigator.share({ text: styleMessage(style), url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url).then(
      () => setOutcome("copied"),
      () => setOutcome("refused"),
    );
  };
  const label = outcome ? LABELS[outcome] : "Share look";
  return (
    <Tool
      icon={outcome === "copied" ? <Check {...ICON} /> : <Palette {...ICON} />}
      label={label}
      name={outcome ? label : "Share look, without your photos"}
      onClick={() => void send()}
    />
  );
}
