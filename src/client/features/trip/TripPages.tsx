import { Pencil } from "lucide-react";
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
  /** With a stop, to take that one again. */
  readonly onShoot: (again?: Stop) => void;
  readonly onPrint: () => void;
  readonly onLeave: () => void;
}

/** The trip so far: the photos flicking past, and a line for each place. */
export function TripPages({ trip, book, onShoot, onPrint, onLeave }: TripPagesProps) {
  const { stops, isKept } = trip;
  const [changing, setChanging] = useState<Stop | null>(null);
  const isFull = stops.length >= STOPS_PER_TRIP;
  const next = ORDINALS[stops.length];
  return (
    <Screen
      title="Same pose, new place"
      back={onLeave}
      figure={
        stops.length > 0 ? (
          <Flipbook stops={stops} />
        ) : (
          <div className={styles.empty}>
            <PoseOutline promptId="show-the-view" className={styles.outline} />
          </div>
        )
      }
      actions={
        <>
          {!isFull && <Button onClick={() => onShoot()}>Take the {next} photo</Button>}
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
          ? "Strike a pose where you are. At the next place, that photo lies over the camera so you can stand in the same spot. Four places make a strip, and photos you already have count too."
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
              <div className={styles.thumb} data-shape={stop.shape}>
                <RowPhoto
                  row={{ kind: "full", photo: stop.photo }}
                  alt={`Photo ${index + 1}`}
                  shape={stop.shape}
                />
              </div>
              <PlaceField stop={stop} number={index + 1} book={book} />
              <IconButton
                label={`Change photo ${index + 1}`}
                icon={<Pencil size={20} strokeWidth={1.5} aria-hidden />}
                onClick={() => setChanging(stop)}
              />
            </li>
          ))}
        </ol>
      )}
      <p className={styles.soft}>
        Kept in this browser and never uploaded. Clearing its data removes them.
      </p>
      <Dialog
        open={changing !== null}
        title="Change this photo?"
        onClose={() => setChanging(null)}
        actions={
          <>
            <Button onClick={() => changing && onShoot(changing)}>Take it again</Button>
            <Button
              variant="secondary"
              onClick={() => {
                if (changing) void book.remove(changing.id);
                setChanging(null);
              }}
            >
              Remove it
            </Button>
            <Button variant="quiet" onClick={() => setChanging(null)}>
              Keep it
            </Button>
          </>
        }
      >
        <p>It is only in this browser, so once it’s removed it can’t be brought back.</p>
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
