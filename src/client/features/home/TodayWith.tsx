import { lazy, Suspense, useState } from "react";
import { useLocation } from "wouter";
import { savedDuos } from "../../days/saved-duos.ts";
import { Button } from "../../ui/index.ts";
import styles from "./ReturnToBooth.module.css";

/** Only for somebody who does Day by Day, so a first visit never waits for it. */
const PoseOfToday = lazy(() =>
  import("./PoseOfToday.tsx").catch(() => ({ default: () => <>see the pose</> })),
);

/** The first thing someone doing Day by Day sees: today's pose, one tap from the camera. */
export function TodayWith() {
  const [, navigate] = useLocation();
  const [duos] = useState(() => savedDuos.all());
  const [newest] = duos;
  if (!newest) return null;

  const isOnlyOne = duos.length === 1;
  const who = isOnlyOne && newest.partnerName ? ` with ${newest.partnerName}` : "";
  return (
    <div className={styles.return}>
      <p>
        Today{who}:{" "}
        <Suspense fallback="…">
          <PoseOfToday />
        </Suspense>
      </p>
      <div className={styles.choices}>
        <Button
          variant="quiet"
          onClick={() => navigate(isOnlyOne ? `/days/${newest.id}` : "/days")}
        >
          Open Day by Day
        </Button>
      </div>
    </div>
  );
}
