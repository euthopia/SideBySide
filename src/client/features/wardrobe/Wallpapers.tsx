import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { type Character, type LookId, wallpaperFor } from "../../mascots/index.ts";
import { toJpegFile } from "../../strip/index.ts";
import { Button, Dialog } from "../../ui/index.ts";
import { type SaveAttempt, saveFiles } from "../booth/deliver-files.ts";
import { SaveResult } from "../booth/stages/SaveChoices.tsx";
import styles from "./Wallpapers.module.css";

interface WallpapersProps {
  readonly wearing: Readonly<Record<Character, LookId>>;
  readonly open: boolean;
  readonly onClose: () => void;
}

/** One for each phone, in whatever the two of them are wearing. */
export function Wallpapers({ wearing, open, onClose }: WallpapersProps) {
  const files = useFiles(open, wearing);
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);
  const save = (which: readonly File[]) => void saveFiles(which).then(setAttempt);
  return (
    <Dialog
      open={open}
      title="One for each phone"
      onClose={onClose}
      actions={
        <Button
          busy={files.length === 0}
          icon={<Download size={20} strokeWidth={1.5} aria-hidden />}
          onClick={() => save(files)}
        >
          Save both
        </Button>
      }
    >
      <p>Keep one and send the other. Then set them on your lock screens.</p>
      <div className={styles.phones}>
        {(["pip", "fig"] as const).map((who) => (
          <img
            key={who}
            src={open ? wallpaperFor(who, wearing[who]) : undefined}
            alt={who === "pip" ? "Pip’s wallpaper" : "Fig’s wallpaper"}
            width={1080}
            height={2340}
          />
        ))}
      </div>
      <SaveResult attempt={attempt} />
    </Dialog>
  );
}

/** Ready before anyone presses save, because a phone only opens its menu straight after a press. */
function useFiles(open: boolean, { pip, fig }: WallpapersProps["wearing"]): readonly File[] {
  const [files, setFiles] = useState<readonly File[]>([]);
  useEffect(() => {
    if (!open) return;
    let isGone = false;
    setFiles([]);
    Promise.all([
      toJpegFile(wallpaperFor("pip", pip), "side-by-side-pip.jpg"),
      toJpegFile(wallpaperFor("fig", fig), "side-by-side-fig.jpg"),
    ]).then(
      (ready) => !isGone && setFiles(ready),
      () => undefined,
    );
    return () => {
      isGone = true;
    };
  }, [open, pip, fig]);
  return files;
}
