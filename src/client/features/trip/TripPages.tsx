import { Trash2 } from "lucide-react";
import { useState } from "react";
import { PoseOutline } from "../../art/index.ts";
import {
  LONGEST_PLACE,
  STOPS_PER_TRIP,
  type Stop,
  type Trip,
  type TripBook,
} from "../../trip/index.ts";
import { Button, Dialog, IconButton, InlineNotice, Screen, TextField } from "../../ui/index.ts";
import { RowPhoto } from "../booth/stages/RowPhoto.tsx";
import { Flipbook } from "./Flipbook.tsx";
import styles from "./trip.module.css";

const ORDINALS = ["first", "second", "third", "last"] as const;

interface TripPagesProps {
  readonly trip: Trip;
  readonly book: TripBook;
  readonly onShoot: () => void;
  readonly onPrint: () => void;
  readonly onLeave: () => void;
}

/** The trip so far: the photos flicking past, and a line for each place. */
export function TripPages({ trip, book, onShoot, onPrint, onLeave }: TripPagesProps) {
  const { stops, isKept } = trip;
  const [removing, setRemoving] = useState<Stop | null>(null);
  const isFull = stops.length >= STOPS_PER_TRIP;
  const next = ORDINALS[stops.length];
  return (
    <Screen
      title="Same pose, new place"
      back={onLeave}
      figure={
        stops.length > 0 ? (
          <Flipbook photos={stops.map(({ photo }) => photo)} />
        ) : (
          <div className={styles.empty}>
            <PoseOutline promptId="show-the-view" className={styles.outline} />
          </div>
        )
      }
      actions={
        <>
          {!isFull && <Button onClick={onShoot}>Take the {next} photo</Button>}
          {stops.length > 0 && (
            <Button variant={isFull ? "primary" : "secondary"} onClick={onPrint}>
              {isFull ? "Print it" : "Print what you have"}
            </Button>
          )}
        </>
      }
    >
      <p>
        {stops.length === 0
          ? "Strike a pose where you are. At the next place, that photo lies over the camera so you can stand in the same spot. Four places make a strip."
          : isFull
            ? "That’s four places. You stay still and the world changes."
            : "Come back to this page at the next place. It remembers where you stood."}
      </p>
      {!isKept && stops.length > 0 && (
        <InlineNotice tone="problem">
          This browser won’t keep your photos after you close the page. Print what you have first.
        </InlineNotice>
      )}
      {stops.length > 0 && (
        <ol className={styles.stops}>
          {stops.map((stop, index) => (
            <li key={stop.id}>
              <div className={styles.thumb}>
                <RowPhoto row={{ kind: "full", photo: stop.photo }} alt={`Photo ${index + 1}`} />
              </div>
              <PlaceField stop={stop} number={index + 1} book={book} />
              <IconButton
                label={`Remove photo ${index + 1}`}
                icon={<Trash2 size={20} strokeWidth={1.5} aria-hidden />}
                onClick={() => setRemoving(stop)}
              />
            </li>
          ))}
        </ol>
      )}
      <p className={styles.soft}>
        Kept in this browser and never uploaded. Clearing its data removes them.
      </p>
      <Dialog
        open={removing !== null}
        title="Remove this photo?"
        onClose={() => setRemoving(null)}
        actions={
          <>
            <Button
              onClick={() => {
                if (removing) void book.remove(removing.id);
                setRemoving(null);
              }}
            >
              Remove it
            </Button>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              Keep it
            </Button>
          </>
        }
      >
        <p>It is only in this browser, so it can’t be brought back.</p>
      </Dialog>
    </Screen>
  );
}

interface PlaceFieldProps {
  readonly stop: Stop;
  readonly number: number;
  readonly book: TripBook;
}

function PlaceField({ stop, number, book }: PlaceFieldProps) {
  const [place, setPlace] = useState(stop.place);
  return (
    <TextField
      label={`Place ${number}`}
      value={place}
      maxLength={LONGEST_PLACE}
      placeholder="Penang, or Day 2"
      onChange={(event) => setPlace(event.currentTarget.value)}
      onBlur={() => void book.name(stop.id, place.trim())}
    />
  );
}
