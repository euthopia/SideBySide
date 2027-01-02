import { dateOf } from "@shared/days/calendar.ts";
import { Maximize, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Code } from "../../app/phone-handoff/index.ts";
import { Wordmark } from "../../art/index.ts";
import {
  type Album,
  guestLink,
  hiddenFromScreen,
  hideFromScreen,
  type OrganisersParty,
  type Poster,
} from "../../party/index.ts";
import { Button, Dialog, IconButton, ScreenTitle, useBackButton } from "../../ui/index.ts";
import { useMediaQuery } from "../booth/hooks/useMediaQuery.ts";
import { useObjectUrl } from "../booth/hooks/useObjectUrl.ts";
import { useWakeLock } from "../booth/hooks/useWakeLock.ts";
import { formatPrintDate } from "../booth/print-date.ts";
import styles from "./BigScreen.module.css";
import { useBigScreen } from "./useBigScreen.ts";

interface BigScreenProps {
  readonly party: OrganisersParty;
  readonly album: Album;
  readonly onLeave: () => void;
}

/** For the television in the hall. Only strips whose guests said everybody may see them. */
export function BigScreen({ party, album, onLeave }: BigScreenProps) {
  const { title, day, contributions, access } = party;
  const screen = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(() => hiddenFromScreen(access.id));
  const [asking, setAsking] = useState<string | null>(null);
  const shown = useBigScreen(album, {
    ids: contributions.map(({ id }) => id).toReversed(),
    hidden,
    places: usePlaces(),
  });
  useWakeLock();
  useBackButton(true, onLeave);
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    [],
  );
  const isEmpty = shown.every(({ id }) => id === null);

  return (
    <main ref={screen} className={styles.screen} data-theme="cherry">
      <aside className={styles.side}>
        <ScreenTitle title={title} className={styles.title} />
        {day && <p className={styles.day}>{formatPrintDate(dateOf(day))}</p>}
        <div className={styles.code}>
          <Code text={guestLink(party)} label="A code that opens the photobooth" />
        </div>
        <p className={styles.ask}>Scan it, take a strip, and say yes to the big screen.</p>
        <Wordmark className={styles.mark} />
      </aside>
      {isEmpty ? (
        <p className={styles.empty}>The first strip goes here.</p>
      ) : (
        <ul className={styles.strips} aria-label="Strips from the guests">
          {shown.map(({ id, poster }, place) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a place stays where it is while strips come and go.
            <li key={place}>
              {id && poster && <Hung key={id} poster={poster} onPick={() => setAsking(id)} />}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.tools}>
        {document.fullscreenEnabled && (
          <IconButton
            label="Fill the screen"
            icon={<Maximize size={22} strokeWidth={1.5} aria-hidden />}
            onClick={() => void screen.current?.requestFullscreen().catch(() => undefined)}
          />
        )}
        <IconButton
          label="Close the big screen"
          icon={<X size={24} strokeWidth={1.5} aria-hidden />}
          onClick={onLeave}
        />
      </div>
      <Dialog
        open={asking !== null}
        title="Take this one down?"
        onClose={() => setAsking(null)}
        actions={
          <>
            <Button
              onClick={() => {
                if (asking) setHidden(hideFromScreen(access.id, asking));
                setAsking(null);
              }}
            >
              Take it down
            </Button>
            <Button variant="secondary" onClick={() => setAsking(null)}>
              Leave it up
            </Button>
          </>
        }
      >
        <p>It won’t come back on this screen. You still have it with the others.</p>
      </Dialog>
    </main>
  );
}

function Hung({ poster, onPick }: { readonly poster: Poster; readonly onPick: () => void }) {
  const url = useObjectUrl(poster.picture);
  const { from, wish } = poster;
  return (
    <button type="button" className={styles.hung} title="Take this one down" onClick={onPick}>
      {url && <img src={url} alt={from ? `A strip from ${from}` : "A strip"} />}
      {(from || wish) && (
        <span className={styles.words}>
          {wish && <q>{wish}</q>}
          {from && <b>{from}</b>}
        </span>
      )}
    </button>
  );
}

/** As many as can be seen from the back of the room. */
function usePlaces(): number {
  const isWide = useMediaQuery("(min-width: 80rem) and (orientation: landscape)");
  const isMedium = useMediaQuery("(min-width: 48rem)");
  if (isWide) return 4;
  return isMedium ? 3 : 2;
}
