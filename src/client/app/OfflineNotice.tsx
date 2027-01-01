import { useSyncExternalStore } from "react";
import { InlineNotice } from "../ui/index.ts";
import styles from "./OfflineNotice.module.css";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

const isOnline = () => navigator.onLine;

export function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, isOnline);
  if (online) return null;
  return (
    <div className={styles.offline}>
      <InlineNotice tone="problem">
        You’re offline. Reconnect to send or answer an invitation.
      </InlineNotice>
    </div>
  );
}
