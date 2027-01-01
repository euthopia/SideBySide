import { ChevronDown } from "lucide-react";
import styles from "./PrivacyPromise.module.css";

export function PrivacyPromise({ hostName }: { readonly hostName: string }) {
  return (
    <details className={styles.promise}>
      <summary>
        <span>Private by default. You decide together what gets shared.</span>
        <ChevronDown size={20} strokeWidth={1.5} aria-hidden />
      </summary>
      <ul>
        <li>Nobody sees you until {hostName} lets you in.</li>
        <li>The live picture goes directly between your phones when the connection allows it.</li>
        <li>
          If a photo has to pass through our server, it is deleted once it’s delivered, or after 24
          hours at most.
        </li>
      </ul>
    </details>
  );
}
