import { useEffect } from "react";

/** Asks the browser to confirm before a tab with unfinished photos is closed or reloaded. */
export function useConfirmUnload(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const confirm = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", confirm);
    return () => window.removeEventListener("beforeunload", confirm);
  }, [active]);
}
