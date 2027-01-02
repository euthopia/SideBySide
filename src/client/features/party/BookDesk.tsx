import { ChevronLeft, ChevronRight, Download, Shuffle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDay } from "../../app/deadline.ts";
import { useSubmission } from "../../app/hooks/index.ts";
import {
  type Book,
  type BookContent,
  createBook,
  MOST_ON_COVER,
  PAPERS,
} from "../../book/index.ts";
import type { Contribution } from "../../party/index.ts";
import { Button, IconButton, InlineNotice, Screen } from "../../ui/index.ts";
import { type SaveAttempt, saveFiles } from "../booth/deliver-files.ts";
import { useRendered } from "../booth/hooks/useRendered.ts";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import styles from "./BookDesk.module.css";
import { countContributions } from "./words.ts";

interface BookDeskProps {
  readonly title: string;
  /** Some time on the day of the party. */
  readonly heldOn: number;
  readonly guests: number;
  /** At least one. */
  readonly gifts: readonly Contribution[];
  readonly onLeave: () => void;
}

const COVER_NAMES = [
  { value: "cherry", label: "Cherry" },
  { value: "butter", label: "Butter" },
  { value: "sky", label: "Sky" },
] as const;
const PAPER_NAMES = [
  { value: "a4", label: "A4" },
  { value: "letter", label: "US Letter" },
] as const;

/** The book on the table: leaf through it, choose how it looks, and take it home. */
export function BookDesk({ title, heldOn, guests, gifts, onLeave }: BookDeskProps) {
  const [colour, setColour] = useState<BookContent["colour"]>("cherry");
  const [paper, setPaper] = useState(usualPaper);
  const [first, setFirst] = useState(0);
  const [at, setAt] = useState(0);

  const book = useMemo(
    () =>
      createBook({
        title,
        facts: [formatDay(heldOn), countContributions(gifts.length, guests)],
        gifts,
        paper,
        colour,
        front: frontFrom(first, gifts.length),
      }),
    [title, heldOn, guests, gifts, paper, colour, first],
  );
  // Changing the front is something to look at, whichever page was open.
  const onCover = (change: () => void) => {
    change();
    setAt(0);
  };
  const { width, height } = PAPERS[paper];

  return (
    <Screen
      title="The party book"
      back={onLeave}
      figure={<Leaves book={book} at={at} ratio={width / height} onTurn={setAt} />}
      actions={<TakeHome key={`${paper} ${colour} ${first}`} book={book} />}
    >
      <p>
        Every strip and every wish on {book.pages} pages, as a PDF. Print it at home, take it to a
        copy shop, or just keep it.
      </p>
      <ChoiceRow
        legend="Cover"
        options={COVER_NAMES}
        value={colour}
        onChange={(next) => onCover(() => setColour(next))}
      />
      {gifts.length > MOST_ON_COVER && (
        <Button
          variant="quiet"
          icon={<Shuffle size={20} strokeWidth={1.5} aria-hidden />}
          onClick={() => onCover(() => setFirst((first + MOST_ON_COVER) % gifts.length))}
        >
          Other strips on the cover
        </Button>
      )}
      <ChoiceRow legend="Paper" options={PAPER_NAMES} value={paper} onChange={setPaper} />
      <p className={styles.soft}>
        Your guests gave these to you. Ask them before you pass the book on.
      </p>
    </Screen>
  );
}

interface LeavesProps {
  readonly book: Book;
  readonly at: number;
  /** How wide a page is for its height. */
  readonly ratio: number;
  readonly onTurn: (page: number) => void;
}

function Leaves({ book, at, ratio, onTurn }: LeavesProps) {
  const page = useRendered(useMemo(() => () => book.page(at), [book, at]));
  const name = at === 0 ? "The cover" : `Page ${at + 1}`;
  return (
    <div className={styles.leaves}>
      <div className={styles.page} style={{ aspectRatio: ratio }}>
        {page.url && <img key={page.url} src={page.url} alt={`${name} of the book`} />}
        {page.status === "failed" && (
          <Button variant="quiet" onClick={page.retry}>
            This page didn’t come out. Try again
          </Button>
        )}
      </div>
      <div className={styles.turn} data-theme="cherry">
        <IconButton
          label="Page before"
          disabled={at === 0}
          icon={<ChevronLeft size={24} strokeWidth={1.5} aria-hidden />}
          onClick={() => onTurn(at - 1)}
        />
        <p role="status">{at === 0 ? "Cover" : `Page ${at + 1} of ${book.pages}`}</p>
        <IconButton
          label="Next page"
          disabled={at === book.pages - 1}
          icon={<ChevronRight size={24} strokeWidth={1.5} aria-hidden />}
          onClick={() => onTurn(at + 1)}
        />
      </div>
    </div>
  );
}

/**
 * Two presses, because a phone opens its menu only right after one, and a whole book takes longer than
 * that to print. Give it a key, and a changed book is made again.
 */
function TakeHome({ book }: { readonly book: Book }) {
  const [file, setFile] = useState<File | null>(null);
  const [done, setDone] = useState(0);
  const [attempt, setAttempt] = useState<SaveAttempt | null>(null);
  const { busy, problem, submit } = useSubmission();
  const left = useRef(new AbortController());
  useEffect(() => {
    const controller = new AbortController();
    left.current = controller;
    return () => controller.abort();
  }, []);

  const make = () =>
    void submit(async () => {
      setDone(0);
      setFile(await book.file(setDone, left.current.signal));
    });
  const save = async (made: File) => setAttempt(await saveFiles([made]));

  return (
    <>
      {attempt === "download" && <p role="status">It’s in your downloads.</p>}
      {(problem || attempt === "failed") && (
        <InlineNotice tone="problem">
          That didn’t work. Your strips are safe, so try again in a moment.
        </InlineNotice>
      )}
      {file ? (
        <Button
          icon={<Download size={20} strokeWidth={1.5} aria-hidden />}
          onClick={() => void save(file)}
        >
          Save the book
        </Button>
      ) : (
        <Button busy={busy} onClick={make}>
          {busy ? `Page ${done + 1} of ${book.pages}` : "Make the book"}
        </Button>
      )}
    </>
  );
}

/** Three in a row from wherever it starts, and round to the beginning again. */
const frontFrom = (first: number, count: number): number[] =>
  Array.from({ length: Math.min(MOST_ON_COVER, count) }, (_, place) => (first + place) % count);

/** North America prints on Letter, and nearly everybody else on A4. */
const usualPaper = (): BookContent["paper"] =>
  /-(US|CA|MX)\b/.test(navigator.language) ? "letter" : "a4";
