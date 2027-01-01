import { useState } from "react";
import { useLocation } from "wouter";
import { savedHearts } from "../../heart/saved-hearts.ts";
import { Button } from "../../ui/index.ts";
import styles from "./ReturnToBooth.module.css";

/** Offered while a half this person sent has not come back, newest first. */
export function ReturnToHeart() {
  const [, navigate] = useLocation();
  const [newest] = useState(() => savedHearts.waiting()[0]);
  if (!newest) return null;

  return (
    <div className={styles.return}>
      <p>Your half-heart is out there.</p>
      <div className={styles.choices}>
        <Button variant="quiet" onClick={() => navigate(`/heart/${newest.id}`)}>
          See if it’s finished
        </Button>
      </div>
    </div>
  );
}
