import { useState } from "react";
import { useLocation } from "wouter";
import { track } from "../../api/index.ts";
import { Button } from "../../ui/index.ts";
import styles from "./FarAwayOffer.module.css";

/** A suggestion once the photo is safely saved. Easy to wave away. */
export function FarAwayOffer() {
  const [dismissed, setDismissed] = useState(false);
  const [, navigate] = useLocation();
  if (dismissed) return null;

  const accept = () => {
    track({ name: "solo_to_invite", mode: "solo" });
    navigate("/invite");
  };
  return (
    <aside className={styles.offer} aria-labelledby="far-away">
      <h2 id="far-away">Take one with someone far away</h2>
      <div>
        <Button variant="secondary" onClick={accept}>
          Invite someone
        </Button>
        <Button variant="quiet" onClick={() => setDismissed(true)}>
          Not now
        </Button>
      </div>
    </aside>
  );
}
