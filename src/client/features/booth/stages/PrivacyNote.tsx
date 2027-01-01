import styles from "./PrivacyNote.module.css";

export function PrivacyNote({ mode }: { readonly mode: "live" | "solo" }) {
  return (
    <p className={styles.note}>
      {mode === "live"
        ? "Private by default. You decide together what gets shared."
        : "Your photos stay on this device unless you share them."}
    </p>
  );
}
