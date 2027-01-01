import { INVITE_CARD_IDS, type InviteCardId } from "@shared/booth/vocabulary.ts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef } from "react";
import { IconButton } from "../../ui/index.ts";
import styles from "./CardPicker.module.css";
import { INVITE_CARDS } from "./cards.ts";
import { InviteTicket } from "./InviteTicket.tsx";

/** Long enough for a swipe to come to rest between scroll events. */
const SETTLED_MS = 120;

interface CardPickerProps {
  readonly value: InviteCardId;
  readonly from: string;
  readonly onChange: (card: InviteCardId) => void;
}

/** Five tickets in a row. Swipe, press one, use the arrows, or use it as a radio group. */
export function CardPicker({ value, from, onChange }: CardPickerProps) {
  const row = useRef<HTMLDivElement>(null);
  const index = INVITE_CARD_IDS.indexOf(value);
  const previous = INVITE_CARD_IDS[index - 1];
  const next = INVITE_CARD_IDS[index + 1];

  useEffect(() => {
    if (row.current) centreTicket(row.current, index);
  }, [index]);

  useEffect(() => {
    const tickets = row.current;
    if (!tickets) return;
    let settled: ReturnType<typeof setTimeout>;
    const pickCentred = () => {
      clearTimeout(settled);
      settled = setTimeout(() => {
        const card = INVITE_CARD_IDS[centredTicket(tickets)];
        if (card) onChange(card);
      }, SETTLED_MS);
    };
    tickets.addEventListener("scroll", pickCentred, { passive: true });
    return () => {
      clearTimeout(settled);
      tickets.removeEventListener("scroll", pickCentred);
    };
  }, [onChange]);

  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Choose a card</legend>
      <div ref={row} className={styles.row}>
        {INVITE_CARD_IDS.map((card) => (
          <label key={card} className={styles.option}>
            <input
              type="radio"
              name="card"
              value={card}
              checked={card === value}
              onChange={() => onChange(card)}
              aria-label={`${INVITE_CARDS[card].name}: ${INVITE_CARDS[card].message}`}
              className="visually-hidden"
            />
            <InviteTicket card={card} from={from} />
          </label>
        ))}
      </div>
      <div className={styles.caption} data-theme="booth">
        <IconButton
          label="Previous card"
          icon={<ChevronLeft size={24} strokeWidth={1.5} aria-hidden />}
          disabled={!previous}
          onClick={() => previous && onChange(previous)}
        />
        <p>{INVITE_CARDS[value].name}</p>
        <IconButton
          label="Next card"
          icon={<ChevronRight size={24} strokeWidth={1.5} aria-hidden />}
          disabled={!next}
          onClick={() => next && onChange(next)}
        />
      </div>
    </fieldset>
  );
}

const middleOf = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

function centreTicket(row: HTMLElement, index: number) {
  const ticket = row.children[index];
  if (ticket) row.scrollBy({ left: middleOf(ticket) - middleOf(row) });
}

function centredTicket(row: HTMLElement): number {
  const distances = Array.from(row.children, (ticket) =>
    Math.abs(middleOf(ticket) - middleOf(row)),
  );
  return distances.indexOf(Math.min(...distances));
}
