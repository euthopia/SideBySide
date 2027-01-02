import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import type { Album, OrganisersParty } from "../../party/index.ts";
import { thumbnail } from "../../strip/index.ts";
import { useRendered } from "../booth/hooks/useRendered.ts";
import { OpenedStrip } from "./OpenedStrip.tsx";
import styles from "./StripWall.module.css";
import { useStrip } from "./useStrip.ts";

/** Sharp on a phone, where the pictures on the wall are about a third of this. */
const THUMBNAIL_WIDTH = 320;

interface StripWallProps {
  readonly party: OrganisersParty;
  readonly album: Album;
  readonly onChanged: () => void;
}

/** Every strip so far, newest first, like prints pinned up in a row. */
export function StripWall({ party, album, onChanged }: StripWallProps) {
  const [openedId, setOpenedId] = useState<string | null>(null);
  const opened = party.contributions.find(({ id }) => id === openedId);
  const count = party.contributions.length;
  return (
    <>
      <ul className={styles.wall}>
        {party.contributions.toReversed().map(({ id }, index) => (
          <li key={id}>
            <PinnedStrip
              album={album}
              id={id}
              number={count - index}
              onOpen={() => setOpenedId(id)}
            />
          </li>
        ))}
      </ul>
      {opened && (
        <OpenedStrip
          key={opened.id}
          party={party}
          album={album}
          entry={opened}
          onClose={() => setOpenedId(null)}
          onRemoved={() => {
            setOpenedId(null);
            onChanged();
          }}
        />
      )}
    </>
  );
}

interface PinnedStripProps {
  readonly album: Album;
  readonly id: string;
  readonly number: number;
  readonly onOpen: () => void;
}

function PinnedStrip({ album, id, number, onOpen }: PinnedStripProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const isSeen = useIsSeen(ref);
  const { contribution, failed, retry } = useStrip(album, id, isSeen);
  const strip = contribution?.strip;
  const { url } = useRendered(
    useMemo(() => (strip ? () => thumbnail(strip, THUMBNAIL_WIDTH) : null), [strip]),
  );
  const from = contribution?.from;
  const name = `Strip ${number}${from ? `, from ${from}` : ""}`;
  return (
    <button
      ref={ref}
      type="button"
      className={styles.pinned}
      aria-label={failed ? `${name}. It didn’t open. Try again` : name}
      onClick={failed ? retry : onOpen}
    >
      <span className={styles.print}>
        {url ? <img src={url} alt="" data-develop /> : failed && "Tap to try again"}
      </span>
      <span className={styles.from}>{from || "\u00A0"}</span>
    </button>
  );
}

/** True from the first time it comes near the screen. A strip is heavy, so none is fetched unseen. */
function useIsSeen(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: "200px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return seen;
}
