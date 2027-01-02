import { useEffect, useState } from "react";
import type { SoloSession } from "../../booth/contracts.ts";
import { createSoloSession } from "../../solo/index.ts";
import { chosenStyle, styleInSearch } from "../../style/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { SoloRoom } from "./SoloRoom.tsx";

export default function SoloBooth() {
  const [session, setSession] = useState<SoloSession | null>(null);

  useEffect(() => {
    const created = createSoloSession(
      styleInSearch(window.location.search) ?? chosenStyle.get() ?? undefined,
    );
    setSession(created);
    return () => created.dispose();
  }, []);

  return session ? (
    <SoloRoom session={session} />
  ) : (
    <LoadingScreen title="Opening the booth" inBooth />
  );
}
