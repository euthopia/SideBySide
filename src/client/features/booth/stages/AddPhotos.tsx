import { Images } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Button, IconButton } from "../../../ui/index.ts";
import type { OwnPhotos } from "../hooks/useOwnPhotos.ts";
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

interface AddPhotosInsteadProps {
  readonly ownPhotos: OwnPhotos;
  readonly several?: boolean;
}

/** What can still be done when the camera stays shut. */
export function AddPhotosInstead({ ownPhotos, several = false }: AddPhotosInsteadProps) {
  const { busy, notice, add } = ownPhotos;
  return (
    <>
      <AddPhotos
        label={several ? "Use photos I already have" : "Use a photo I already have"}
        look="words"
        busy={busy}
        several={several}
        onAdd={add}
      />
      {notice && <p role="alert">{notice}</p>}
    </>
  );
}

interface BesideShutterProps extends AddPhotosInsteadProps {
  readonly children: ReactNode;
}

/** Where a phone’s own camera keeps them: beside the shutter. */
export function BesideShutter({ ownPhotos, several = false, children }: BesideShutterProps) {
  return (
    <div className={styles.row}>
      <AddPhotos
        label={several ? "Add my own photos" : "Add my own photo"}
        look="icon"
        busy={ownPhotos.busy}
        several={several}
        onAdd={ownPhotos.add}
      />
      {children}
    </div>
  );
}
