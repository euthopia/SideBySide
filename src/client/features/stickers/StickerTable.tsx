import { ArrowLeft, Download, Minus, Plus, RotateCcw, RotateCw, Trash2, Undo2 } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useReducer, useRef, useState } from "react";
import { useWardrobe } from "../../mascots/index.ts";
import {
  type ArtId,
  arrange,
  artName,
  artPicture,
  cornerOf,
  EMPTY_TABLE,
  mascotIn,
  middleOf,
  NEW_SIZE,
  PROP_IDS,
  pasteStickers,
  type Sticker,
} from "../../stickers/index.ts";
import { Button, IconButton, InlineNotice, ScreenTitle, useBackButton } from "../../ui/index.ts";
import { type SaveAttempt, saveFiles } from "../booth/deliver-files.ts";
import { useObjectUrl } from "../booth/hooks/useObjectUrl.ts";
import { Dock, Tool } from "../booth/stages/Dock.tsx";
import { SaveResult } from "../booth/stages/SaveChoices.tsx";
import styles from "./StickerTable.module.css";
import { useStickerHands } from "./useStickerHands.ts";

const ICON = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

/** Whoever opens the table holds what is on it, so it is all still there the next time. */
export function useStickers() {
  const [table, dispatch] = useReducer(arrange, EMPTY_TABLE);
  const [picture, setPicture] = useState<Blob | null>(null);
  const [wasOpened, setWasOpened] = useState(false);
  return {
    table,
    dispatch,
    /** The print being decorated, or null while the table is closed. */
    picture,
    wasOpened,
    open: (print: Blob) => {
      setPicture(print);
      setWasOpened(true);
    },
    close: () => setPicture(null),
  };
}

interface StickerTableProps {
  /** The print to decorate. What is made here is a copy. */
  readonly picture: Blob;
  readonly stickers: ReturnType<typeof useStickers>;
  readonly alt: string;
  /** What may be done with the copy besides saving it. */
  readonly afterwards: (files: readonly File[]) => ReactNode;
  readonly onSaved: () => void;
  readonly onLeave: () => void;
}

/** A print on the table, and a tray of things to put on it. */
export function StickerTable({
  picture,
  stickers: { table, dispatch },
  alt,
  afterwards,
  onSaved,
  onLeave,
}: StickerTableProps) {
  useBackButton(true, onLeave);
  const { stickers } = table;
  const [heldId, setHeldId] = useState<number | null>(null);
  const held = stickers.find(({ id }) => id === heldId);
  const { wearing } = useWardrobe();
  const url = useObjectUrl(picture);
  const view = useRef<HTMLDivElement>(null);
  const print = useRef<HTMLDivElement>(null);
  const { files, failed } = useCopy(picture, stickers);
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);

  const add = (art: ArtId) => {
    const window = view.current?.getBoundingClientRect();
    const paper = print.current?.getBoundingClientRect();
    if (!window || !paper) return;
    // A strip is longer than most screens, so it lands on the part that can be seen.
    const seenAt = (edge: number) => (edge - paper.top) / paper.height;
    const landing = {
      seen: {
        top: Math.max(seenAt(window.top), 0),
        bottom: Math.min(seenAt(window.bottom), 1),
      },
      ratio: paper.height / paper.width,
      size: NEW_SIZE,
    };
    const mascot = mascotIn(art);
    const place = mascot
      ? cornerOf(landing, mascot === "pip" ? "left" : "right")
      : middleOf(landing);
    dispatch({ type: "add", art, ...place });
    setHeldId(table.lastId + 1);
  };
  const adjust = (to: Partial<Sticker>) => {
    if (!held) return;
    dispatch({ type: "begin" });
    dispatch({ type: "change", id: held.id, to });
  };
  const save = async () => {
    const result = await saveFiles(files);
    setAttempt(result);
    if (result === "menu" || result === "download") onSaved();
  };
  const tray: readonly ArtId[] = [`pip-${wearing.pip}`, `fig-${wearing.fig}`, ...PROP_IDS];

  return (
    <div className={styles.table}>
      <header className={styles.bar}>
        <IconButton
          label="Back to your strip"
          icon={<ArrowLeft {...ICON} size={24} />}
          onClick={onLeave}
        />
        <ScreenTitle title="Add stickers" className={styles.title} />
        <IconButton
          label="Undo"
          icon={<Undo2 {...ICON} size={22} />}
          disabled={table.past.length === 0}
          onClick={() => dispatch({ type: "undo" })}
        />
      </header>
      <main className={styles.main}>
        <div
          ref={view}
          className={styles.view}
          data-theme="booth"
          onPointerDown={(event) => {
            if (!(event.target as Element).closest("button")) setHeldId(null);
          }}
        >
          <div ref={print} className={styles.print}>
            {url && <img src={url} alt={alt} />}
            {stickers.map((sticker) => (
              <StickerOnPrint
                key={sticker.id}
                sticker={sticker}
                isHeld={sticker.id === heldId}
                pictureSize={() =>
                  print.current?.getBoundingClientRect() ?? { width: 1, height: 1 }
                }
                onHold={() => setHeldId(sticker.id)}
                onBegin={() => dispatch({ type: "begin" })}
                onChange={(to) => dispatch({ type: "change", id: sticker.id, to })}
                onRemove={() => dispatch({ type: "remove", id: sticker.id })}
              />
            ))}
          </div>
        </div>
        <div className={styles.side}>
          <div className={styles.tools}>
            {held ? (
              <Dock>
                <Tool
                  icon={<Minus {...ICON} />}
                  label="Smaller"
                  name="Smaller"
                  onClick={() => adjust({ size: held.size / 1.15 })}
                />
                <Tool
                  icon={<Plus {...ICON} />}
                  label="Bigger"
                  name="Bigger"
                  onClick={() => adjust({ size: held.size * 1.15 })}
                />
                <Tool
                  icon={<RotateCcw {...ICON} />}
                  label="Left"
                  name="Turn left"
                  onClick={() => adjust({ turn: held.turn - 15 })}
                />
                <Tool
                  icon={<RotateCw {...ICON} />}
                  label="Right"
                  name="Turn right"
                  onClick={() => adjust({ turn: held.turn + 15 })}
                />
                <Tool
                  icon={<Trash2 {...ICON} />}
                  label="Remove"
                  name={`Remove ${artName(held.art)}`}
                  onClick={() => dispatch({ type: "remove", id: held.id })}
                />
              </Dock>
            ) : (
              <p className={styles.hint}>
                Tap one to add it. Drag to move it, pinch to size and turn it.
              </p>
            )}
          </div>
          <ul className={styles.tray} aria-label="Stickers">
            {tray.map((art) => (
              <li key={art}>
                <button type="button" aria-label={`Add ${artName(art)}`} onClick={() => add(art)}>
                  <img src={artPicture(art)} alt="" loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            {failed && (
              <InlineNotice tone="problem">
                The stickers didn’t stick. Your strip is safe. Undo the last one and try again.
              </InlineNotice>
            )}
            <Button
              disabled={stickers.length === 0}
              busy={stickers.length > 0 && files.length === 0 && !failed}
              icon={<Download {...ICON} />}
              onClick={() => void save()}
            >
              Save with stickers
            </Button>
            {stickers.length > 0 && afterwards(files)}
            <SaveResult attempt={attempt} />
          </div>
        </div>
      </main>
    </div>
  );
}

interface StickerOnPrintProps {
  readonly sticker: Sticker;
  readonly isHeld: boolean;
  readonly pictureSize: () => { readonly width: number; readonly height: number };
  readonly onHold: () => void;
  readonly onBegin: () => void;
  readonly onChange: (to: Partial<Omit<Sticker, "id">>) => void;
  readonly onRemove: () => void;
}

function StickerOnPrint({ sticker, isHeld, onHold, ...hands }: StickerOnPrintProps) {
  const handlers = useStickerHands({ sticker, ...hands });
  const { art, x, y, size, turn } = sticker;
  return (
    <button
      type="button"
      className={styles.sticker}
      aria-pressed={isHeld}
      aria-label={`${artName(art)}. Arrow keys move it, plus and minus size it, square brackets turn it`}
      style={
        {
          "--x": `${x * 100}%`,
          "--y": `${y * 100}%`,
          "--size": `${size * 100}%`,
          "--turn": `${turn}deg`,
        } as CSSProperties
      }
      onFocus={onHold}
      {...handlers}
    >
      <img src={artPicture(art)} alt="" draggable={false} />
    </button>
  );
}

/** Long enough that a drag is over before the copy is drawn again at full size. */
const SETTLED_MS = 350;

/** The finished copy, ready before anyone presses save: phones open their menu only on a press. */
function useCopy(picture: Blob, stickers: readonly Sticker[]) {
  const [files, setFiles] = useState<readonly File[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFiles([]);
    setFailed(false);
    if (stickers.length === 0) return;
    let isOld = false;
    const timer = setTimeout(() => {
      pasteStickers(picture, stickers).then(
        (copy) => {
          if (isOld) return;
          setFiles([new File([copy], "side-by-side-stickers.jpg", { type: "image/jpeg" })]);
        },
        () => !isOld && setFailed(true),
      );
    }, SETTLED_MS);
    return () => {
      isOld = true;
      clearTimeout(timer);
    };
  }, [picture, stickers]);
  return { files, failed };
}
