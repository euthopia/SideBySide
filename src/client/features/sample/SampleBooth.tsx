import { useEffect, useState } from "react";
import type { SoloSession } from "../../booth/contracts.ts";
import { openSampleCamera } from "../../sample/index.ts";
import { createSoloSession } from "../../solo/index.ts";
import { chosenStyle } from "../../style/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { SoloRoom } from "../solo/SoloRoom.tsx";
import styles from "./sample.module.css";

/** The real booth with two sample people in front of it, for anyone without a camera to hand. */
export default function SampleBooth() {
  const [session, setSession] = useState<SoloSession | null>(null);
  useEffect(() => {
    const created = createSoloSession(chosenStyle.get() ?? undefined);
    setSession(created);
    return () => created.dispose();
  }, []);
  if (!session) return <LoadingScreen title="Opening the sample booth" inBooth />;
  return (
    <>
      <SoloRoom session={session} sampleCamera={openSampleCamera} />
      <p className={styles.badge}>Sample booth. Your camera is off.</p>
    </>
  );
}
