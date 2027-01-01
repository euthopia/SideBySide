import { promptText } from "@shared/booth/prompts.ts";
import { dayOn } from "@shared/days/calendar.ts";
import { poseOf } from "@shared/days/daily-pose.ts";
import { useState } from "react";
import { useLocation } from "wouter";
import { savedDuos } from "../../days/saved-duos.ts";
import { Button } from "../../ui/index.ts";
import styles from "./ReturnToBooth.module.css";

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
        Today{who}: {promptText(poseOf(dayOn(new Date())))}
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
