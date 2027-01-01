import { useState } from "react";
import { useLocation } from "wouter";
import { savedSeat } from "../../api/index.ts";
import { Button, Dialog } from "../../ui/index.ts";
import styles from "./ReturnToBooth.module.css";

/** Offered when this device still holds a seat in a room. */
export function ReturnToBooth() {
  const [, navigate] = useLocation();
  const [hasSeat, setHasSeat] = useState(() => savedSeat.load() !== null);
  const [confirming, setConfirming] = useState(false);

  if (!hasSeat) return null;

  const discard = () => {
    savedSeat.clear();
    setHasSeat(false);
  };

  return (
    <div className={styles.return}>
      <p>Your last booth is still open.</p>
      <div className={styles.choices}>
        <Button variant="quiet" onClick={() => navigate("/booth")}>
          Go back to your booth
        </Button>
        <Button variant="quiet" onClick={() => setConfirming(true)}>
          Discard
        </Button>
      </div>
      <Dialog
        open={confirming}
        title="Discard this booth?"
        onClose={() => setConfirming(false)}
        actions={
          <>
            <Button onClick={discard}>Discard booth</Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </>
        }
      >
        <p>This phone gives up its place. You can’t return to that booth or its photos.</p>
      </Dialog>
    </div>
  );
}
