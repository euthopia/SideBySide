import { Images } from "lucide-react";
import { useRef } from "react";
import { Button, IconButton } from "../../../ui/index.ts";
import styles from "./AddPhotos.module.css";

interface AddPhotosProps {
  readonly label: string;
  /** A picture of it beside the shutter, or the words where there is room for them. */
  readonly look: "icon" | "words";
  readonly busy: boolean;
  /** Whether more than one can go in. */
  readonly several?: boolean;
  readonly onAdd: (files: readonly File[]) => void;
}

/** Opens the phone's own photos. What somebody picks stays on this device. */
export function AddPhotos({ label, look, busy, several = false, onAdd }: AddPhotosProps) {
  const input = useRef<HTMLInputElement>(null);
  const open = () => input.current?.click();
  const icon = <Images size={22} strokeWidth={1.5} aria-hidden />;
  return (
    <>
      {look === "icon" ? (
        <IconButton
          label={label}
          icon={icon}
          className={styles.icon}
          disabled={busy}
          onClick={open}
        />
      ) : (
        <Button variant="secondary" icon={icon} busy={busy} onClick={open}>
          {label}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={several}
        hidden
        data-testid="own-photos"
        onChange={({ currentTarget }) => {
          const files = [...(currentTarget.files ?? [])];
          // So that picking the same one again is a change too.
          currentTarget.value = "";
          if (files.length > 0) onAdd(files);
        }}
      />
    </>
  );
}
