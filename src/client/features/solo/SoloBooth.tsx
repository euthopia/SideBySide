import { useEffect, useState } from "react";
import type { SoloSession } from "../../booth/contracts.ts";
import { createSoloSession } from "../../solo/index.ts";
import { chosenStyle } from "../../style/index.ts";
import { Screen } from "../../ui/index.ts";
import { SoloRoom } from "./SoloRoom.tsx";

export default function SoloBooth() {
  const [session, setSession] = useState<SoloSession | null>(null);

  useEffect(() => {
    const created = createSoloSession(chosenStyle.get() ?? undefined);
    setSession(created);
    return () => created.dispose();
  }, []);

  return session ? <SoloRoom session={session} /> : <Screen title="Opening the booth" />;
}
