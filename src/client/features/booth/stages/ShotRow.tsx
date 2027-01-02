import type { StripRow } from "../../../booth/contracts.ts";
import { RowPhoto } from "./RowPhoto.tsx";
import styles from "./ShotRow.module.css";

/**
 * What a slot holds on this device. "arriving" is taken, but a half is still on its way. "lost" will
 * never be whole here, because its halves are on another device. "secret" is
 * taken, and not to be seen yet.
 */
export type SlotPhoto = StripRow | "empty" | "arriving" | "lost" | "secret";

interface ShotRowProps {
  readonly photos: readonly SlotPhoto[];
  /** The slot being shot or looked at. */
  readonly current: number | null;
  /** Makes each photo a button. */
  readonly onSelect?: (slot: number) => void;
}

/** The strip so far, lying on its side. */
export function ShotRow({ photos, current, onSelect }: ShotRowProps) {
  return (
    <ol className={styles.row}>
      {photos.map((photo, slot) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a slot is its position on the strip.
        <li key={slot} className={slot === current ? styles.current : undefined}>
          {onSelect ? (
            <button
              type="button"
              aria-pressed={slot === current}
              aria-label={`Photo ${slot + 1}${typeof photo === "string" ? WAITING[photo] : ""}`}
              onClick={() => onSelect(slot)}
            >
              <SlotPicture photo={photo} slot={slot} />
            </button>
          ) : (
            <SlotPicture photo={photo} slot={slot} />
          )}
        </li>
      ))}
    </ol>
  );
}

const WAITING: Readonly<Record<Extract<SlotPhoto, string>, string>> = {
  empty: "",
  arriving: ", still arriving",
  lost: ", not on this device",
  secret: ", still a secret",
};

function SlotPicture({ photo, slot }: { readonly photo: SlotPhoto; readonly slot: number }) {
  if (photo === "empty") return <span className={styles.blank} />;
  if (photo === "arriving") return <span className={styles.arriving}>Arriving</span>;
  if (photo === "lost") return <span className={styles.arriving}>Not here</span>;
  if (photo === "secret") return <span className={styles.secret} />;
  return <RowPhoto row={photo} alt={`Photo ${slot + 1}`} />;
}
