import { useEffect, useState } from "react";
import type { SoloSession } from "../../booth/contracts.ts";

/** A session for as long as the screen is open. Null for a moment before it starts. */
export function useSoloSession(create: () => SoloSession): SoloSession | null {
  const [session, setSession] = useState<SoloSession | null>(null);

  useEffect(() => {
    const created = create();
    setSession(created);
    return () => created.dispose();
  }, [create]);

  return session;
}
