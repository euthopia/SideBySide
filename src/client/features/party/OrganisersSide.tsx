import { BookHeart, Printer, Share } from "lucide-react";
import { useCallback, useState } from "react";
import { formatDay, formatDeadline } from "../../app/deadline.ts";
import {
  createAlbum,
  guestLink,
  type OrganisersParty,
  openContribution,
  organiserLink,
} from "../../party/index.ts";
import { Button, CopyButton, Screen } from "../../ui/index.ts";
import { PartyBook } from "./PartyBook.tsx";
import { PartySettings } from "./PartySettings.tsx";
import { PartySign } from "./PartySign.tsx";
import { PrintedSign } from "./PrintedSign.tsx";
import styles from "./party.module.css";
import { SaveEverything } from "./SaveEverything.tsx";
import { StripWall } from "./StripWall.tsx";
import { countContributions } from "./words.ts";

/** Doors close at midnight as a rule, and the last minute before it says which night is meant. */
const MINUTE_MS = 60_000;

interface OrganisersSideProps {
  readonly party: OrganisersParty;
  readonly onChanged: () => void;
}

/** The organiser's side: the sign for the table, and everything guests have given so far. */
export function OrganisersSide({ party, onChanged }: OrganisersSideProps) {
  const [album] = useState(() => createAlbum((id) => openContribution(party, id)));
  const { title, organiser, day, isOpen, closesAt, erasedAt, contributions, contributors } = party;
  const sign = { title, organiser, day, link: guestLink(party) };
  const hasStrips = contributions.length > 0;
  const [inBook, setInBook] = useState(false);
  const closeBook = useCallback(() => setInBook(false), []);

  if (inBook) return <PartyBook party={party} album={album} onLeave={closeBook} />;

  return (
    <Screen
      title={title}
      back="/"
      aside={<PartySettings party={party} onChanged={onChanged} />}
      figure={<PartySign {...sign} isBrief={hasStrips} />}
      actions={
        <div className={styles.pair}>
          {isOpen && <SendParty link={sign.link} title={title} />}
          {isOpen ? (
            <Button
              variant="secondary"
              icon={<Printer size={20} strokeWidth={1.5} aria-hidden />}
              onClick={() => window.print()}
            >
              Print the sign
            </Button>
          ) : (
            hasStrips && <SaveEverything party={party} album={album} />
          )}
        </div>
      }
    >
      <PrintedSign {...sign} />
      <section className={styles.section} aria-label="Strips from your guests">
        <p className={styles.count} role="status">
          {hasStrips
            ? countContributions(contributions.length, contributors)
            : isOpen
              ? "No strips yet. They’ll appear here."
              : "Nobody gave a strip."}
        </p>
        {hasStrips && <StripWall party={party} album={album} onChanged={onChanged} />}
        {hasStrips && (
          <div className={styles.keep}>
            <Button
              variant="secondary"
              icon={<BookHeart size={20} strokeWidth={1.5} aria-hidden />}
              onClick={() => setInBook(true)}
            >
              Make a guest book
            </Button>
            {isOpen && <SaveEverything party={party} album={album} />}
          </div>
        )}
      </section>
      <p className={styles.soft}>
        {isOpen
          ? `Guests can add strips until ${formatDeadline(closesAt - MINUTE_MS)}.`
          : "Guests can’t add strips now."}{" "}
        Only you can open them. We delete everything on {formatDay(erasedAt)}, so save what you want
        to keep.
      </p>
      <div className={styles.section}>
        <p className={styles.soft}>
          This browser remembers that you’re the host. Keep your own link somewhere safe too.
          Without it, nobody can open the strips for you.
        </p>
        <CopyButton text={organiserLink(party)} label="Copy my own link" variant="quiet" />
      </div>
    </Screen>
  );
}

function SendParty({ link, title }: { readonly link: string; readonly title: string }) {
  if (typeof navigator.share !== "function") {
    return <CopyButton text={link} label="Copy the link" variant="primary" />;
  }
  // Closing the share menu is not a failure, and the browser does not say what was chosen.
  const share = () =>
    void navigator.share({ text: `The photobooth for ${title}`, url: link }).catch(() => undefined);
  return (
    <Button icon={<Share size={20} strokeWidth={1.5} aria-hidden />} onClick={share}>
      Send the link
    </Button>
  );
}
