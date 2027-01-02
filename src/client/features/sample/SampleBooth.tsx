import { useCallback, useEffect, useState } from "react";
import type { SoloSession } from "../../booth/contracts.ts";
import { openSampleCamera, SAMPLE_PROMPTS } from "../../sample/index.ts";
import { createSoloSession } from "../../solo/index.ts";
import { chosenStyle } from "../../style/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { SoloRoom } from "../solo/SoloRoom.tsx";
import styles from "./sample.module.css";

/** The real booth with a sample person in front of it, for anyone without a camera to hand. */
export default function SampleBooth() {
  const [session, setSession] = useState<SoloSession | null>(null);
  useEffect(() => {
    const created = createSoloSession({
      style: chosenStyle.get() ?? undefined,
      prompts: SAMPLE_PROMPTS,
    });
    setSession(created);
    return () => created.dispose();
  }, []);
  const openCamera = useCallback(
    () =>
      openSampleCamera(() => {
        const { prompts, shot, photos } = session?.get() ?? {};
        return prompts?.[shot?.slot ?? photos?.indexOf(null) ?? 0];
      }),
    [session],
  );
  if (!session) return <LoadingScreen title="Opening the sample booth" inBooth />;
  return (
    <>
      <p className={styles.badge}>Sample booth, made-up person. Camera off.</p>
      <SoloRoom session={session} sampleCamera={openCamera} />
    </>
  );
}
