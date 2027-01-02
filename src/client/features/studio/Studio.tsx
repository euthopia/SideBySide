import { Heart, Shuffle } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocation } from "wouter";
import type { StripRow, Style } from "../../booth/contracts.ts";
import { samplePhotos } from "../../sample/index.ts";
import { chosenStyle, favouriteStyles, isSameStyle, styleName } from "../../style/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button, IconButton } from "../../ui/index.ts";
import { ChoiceRow } from "../booth/stages/ChoiceRow.tsx";
import { FilmPicker } from "../booth/stages/FilmPicker.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import { Favourites } from "./Favourites.tsx";
import { SendStyle } from "./SendStyle.tsx";
import styles from "./Studio.module.css";
import { shuffledStyle } from "./shuffle.ts";
import { type PreviewShape, useStylePreview } from "./useStylePreview.ts";

const ICON = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;
const SHAPES: readonly { readonly value: PreviewShape; readonly label: string }[] = [
  { value: "strip", label: "Strip" },
  { value: "square", label: "Square" },
  { value: "card", label: "One photo" },
];

interface StudioProps {
  readonly style: Style;
  readonly onChange: (style: Style) => void;
}

/** Every film on every paper, on two people who are already here, before anyone is invited. */
export default function Studio({ style, onChange }: StudioProps) {
  const [, navigate] = useLocation();
  const hasFilms = useIsOn("films");
  const look: Style = hasFilms ? style : { ...style, film: "original" };
  const rows = useSampleRows();
  const [sample] = rows ?? [];
  const [shape, setShape] = useState<PreviewShape>("strip");
  const [comparing, setComparing] = useState(false);
  const canCompare = look.film !== "original";
  const preview = useStylePreview(rows, look, shape);
  const isBefore = comparing && canCompare && preview.before !== null;
  const favourites = useSyncExternalStore(favouriteStyles.subscribe, favouriteStyles.get);
  const isFavourite = favourites.some((kept) => isSameStyle(kept, look));

  const startWith = (path: string) => {
    chosenStyle.set(look);
    navigate(path);
  };

  return (
    <div className={styles.studio}>
      <div className={styles.stand}>
        <div className={styles.print} data-shape={shape} aria-busy={preview.isDrawing}>
          {preview.after && (
            <img
              key={shape}
              src={isBefore ? (preview.before ?? "") : preview.after}
              alt={`Two people on a print, ${isBefore ? "before the film" : styleName(look)}`}
            />
          )}
        </div>
        <div className={styles.view}>
          <ChoiceRow
            legend="Show it as"
            legendHidden
            options={SHAPES}
            value={shape}
            onChange={setShape}
          />
          {hasFilms && (
            <Button
              variant="quiet"
              className={styles.compare}
              disabled={!canCompare}
              aria-pressed={comparing}
              onPointerDown={() => setComparing(true)}
              onPointerUp={() => setComparing(false)}
              onPointerLeave={() => setComparing(false)}
              onPointerCancel={() => setComparing(false)}
              onKeyDown={({ key }) => (key === " " || key === "Enter") && setComparing(true)}
              onKeyUp={() => setComparing(false)}
              onBlur={() => setComparing(false)}
            >
              Hold to see it without the film
            </Button>
          )}
        </div>
      </div>
      <div className={styles.choices} data-theme="paper">
        <div className={styles.heading}>
          <p aria-live="polite">{styleName(look)}</p>
          <IconButton
            label="Shuffle"
            icon={<Shuffle {...ICON} />}
            onClick={() => onChange(shuffledStyle(look, hasFilms))}
          />
          <IconButton
            label={isFavourite ? "Remove from your favourites" : "Keep as a favourite"}
            icon={<Heart {...ICON} fill={isFavourite ? "currentColor" : "none"} />}
            aria-pressed={isFavourite}
            className={isFavourite ? styles.kept : undefined}
            onClick={() => favouriteStyles.toggle(look)}
          />
        </div>
        <Favourites styles={favourites} current={look} onChoose={onChange} />
        {hasFilms && sample && (
          <FilmPicker
            value={look.film}
            sample={sample}
            onChange={(film) => onChange({ ...style, film })}
          />
        )}
        <div className={styles.papers}>
          <h3>Paper</h3>
          <FramePicker value={look.frame} onChange={(frame) => onChange({ ...style, frame })} />
        </div>
        <div className={styles.actions}>
          <Button onClick={() => startWith("/invite")}>Use it with someone</Button>
          <Button variant="secondary" onClick={() => startWith("/solo")}>
            Use it on this phone
          </Button>
          <SendStyle style={look} variant="quiet" />
        </div>
      </div>
    </div>
  );
}

/** Four different photos, as a booth would have taken them. */
function useSampleRows(): readonly StripRow[] | null {
  const [rows, setRows] = useState<readonly StripRow[] | null>(null);
  useEffect(() => {
    let isGone = false;
    samplePhotos().then(
      (photos) => !isGone && setRows(photos.map((photo) => ({ kind: "split", ...photo }))),
      () => undefined,
    );
    return () => {
      isGone = true;
    };
  }, []);
  return rows;
}
