import { useEffect, useState } from "react";
import type { SoloSession } from "../../booth/contracts.ts";
import { createSoloSession } from "../../solo/index.ts";
import { chosenStyle, styleInSearch } from "../../style/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { SoloRoom } from "./SoloRoom.tsx";

/** Where the home page sends somebody who is on their own. */
const FOUR_SIDES = "/solo/four-sides";

export default function SoloBooth() {
  const [session, setSession] = useState<SoloSession | null>(null);

  useEffect(() => {
    const created = createSoloSession({
      style: styleInSearch(window.location.search) ?? chosenStyle.get() ?? undefined,
      mood: window.location.pathname === FOUR_SIDES ? "four-sides" : undefined,
    });
    setSession(created);
    return () => created.dispose();
  }, []);

  return session ? (
    <SoloRoom session={session} />
  ) : (
    <LoadingScreen title="Opening the booth" inBooth />
  );
}
