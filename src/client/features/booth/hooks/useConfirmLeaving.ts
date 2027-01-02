import { useEffect } from "react";
import { useBackButton } from "../../../ui/index.ts";

/**
 * Photos that exist only on this page are never lost by accident. The browser asks before a tab is
 * closed or reloaded, and its Back button does what `onBack` says.
 */
export function useConfirmLeaving(active: boolean, onBack: () => void): void {
  useBackButton(active, onBack);
  useEffect(() => {
    if (!active) return;
    const confirm = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", confirm);
    return () => window.removeEventListener("beforeunload", confirm);
  }, [active]);
}
