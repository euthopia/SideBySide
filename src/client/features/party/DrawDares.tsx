import { dareText, drawDares } from "@shared/booth/dares.ts";
import { type Company, SHOTS_PER_STRIP } from "@shared/booth/vocabulary.ts";
import { Shuffle } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { HeartMark } from "../../art/index.ts";
import type { DrawnDares } from "../../booth/contracts.ts";
import { Button, IconButton, Screen, useBackButton } from "../../ui/index.ts";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import styles from "./DrawDares.module.css";

const WHO: readonly { readonly value: Company; readonly label: string }[] = [
  { value: "one", label: "Just me" },
  { value: "two", label: "Two of us" },
  { value: "crowd", label: "A crowd" },
];

interface Table extends DrawnDares {
  /** Places of the cards somebody has turned over. */
  readonly turned: readonly number[];
}

const PLACES = Array.from({ length: SHOTS_PER_STRIP }, (_, place) => place);

function deal(company: Company, dealt: readonly string[] = []): Table {
  const hand = drawDares({ company, count: PLACES.length, exclude: dealt, random: Math.random });
  return { company, hand, turned: [], dealt: [...dealt, ...hand] };
}

function swapAt({ company, hand, turned, dealt }: Table, place: number): Table {
  // What is on the table is the last thing that should come back.
  const exclude = [...dealt, ...hand];
  const [dare] = drawDares({ company, count: 1, exclude, random: Math.random });
  if (dare === undefined) return { company, hand, turned, dealt };
  return { company, hand: hand.with(place, dare), turned, dealt: [...dealt, dare] };
}

interface DrawDaresProps {
  readonly onDrawn: (dares: DrawnDares) => void;
  readonly onBack: () => void;
}

/** Four cards face down. Nobody has to do one they don't like, so every card can be swapped. */
export function DrawDares({ onDrawn, onBack }: DrawDaresProps) {
  const [table, setTable] = useState(() => deal("crowd"));
  useBackButton(true, onBack);
  const { company, hand, turned, dealt } = table;
  const turn = (places: readonly number[]) =>
    setTable((current) => ({
      ...current,
      turned: [...new Set([...current.turned, ...places])],
    }));

  return (
    <Screen
      title="Draw your dares"
      back={onBack}
      figure={
        <ol className={styles.table}>
          {PLACES.map((place) => (
            <DareCard
              // A new deal is four new cards. A swap is the same card with something else on it.
              key={`${company} ${place}`}
              number={place + 1}
              text={dareText(hand[place] ?? "") ?? ""}
              isTurned={turned.includes(place)}
              onTurn={() => turn([place])}
              onSwap={() => setTable((current) => swapAt(current, place))}
            />
          ))}
        </ol>
      }
      actions={
        turned.length < hand.length ? (
          <Button onClick={() => turn(PLACES)}>
            {turned.length === 0 ? "Turn them over" : "Turn over the rest"}
          </Button>
        ) : (
          <Button
            // A double tap on "Turn them over" would skip the cards.
            onClick={({ detail }) => detail < 2 && onDrawn({ company, hand, dealt })}
          >
            Open the booth
          </Button>
        )
      }
    >
      <ChoiceRow
        legend="Who’s in the photos?"
        options={WHO}
        value={company}
        onChange={(next) => setTable((current) => deal(next, current.dealt))}
      />
      <p>One dare for each photo. Swap any card you don’t fancy.</p>
    </Screen>
  );
}

interface DareCardProps {
  /** Which photo it is for, counted from 1. */
  readonly number: number;
  readonly text: string;
  readonly isTurned: boolean;
  readonly onTurn: () => void;
  readonly onSwap: () => void;
}

function DareCard({ number, text, isTurned, onTurn, onSwap }: DareCardProps) {
  const back = useRef<HTMLButtonElement>(null);
  const front = useRef<HTMLDivElement>(null);
  // The button somebody just pressed is on the other side now.
  useLayoutEffect(() => {
    if (isTurned && document.activeElement === back.current) {
      front.current?.querySelector("button")?.focus({ preventScroll: true });
    }
  }, [isTurned]);

  return (
    <li className={styles.card} data-turned={isTurned ? "" : undefined}>
      <button
        ref={back}
        type="button"
        className={styles.back}
        aria-label={`Turn over card ${number}`}
        inert={isTurned}
        onClick={onTurn}
      >
        <HeartMark />
      </button>
      <div className={styles.front} ref={front}>
        <p aria-live="polite">{isTurned && <span key={text}>{text}</span>}</p>
        {isTurned && (
          <IconButton
            label={`Swap dare ${number}`}
            icon={<Shuffle size={18} strokeWidth={1.75} aria-hidden />}
            onClick={onSwap}
          />
        )}
      </div>
    </li>
  );
}
