import { FILM_IDS, type FilmId } from "@shared/booth/vocabulary.ts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useRef } from "react";
import type { StripRow } from "../../../booth/contracts.ts";
import { FilmSwatch, filmDetails } from "../../../strip/index.ts";
import { IconButton } from "../../../ui/index.ts";
import styles from "./FilmPicker.module.css";

const ARROW = { size: 20, strokeWidth: 1.5, "aria-hidden": true } as const;

interface FilmPickerProps {
  readonly value: FilmId;
  /** Shown in every film, like a contact sheet. */
  readonly sample: StripRow;
  readonly onChange: (film: FilmId) => void;
}

/** A strip of negatives to choose from. It swipes, and the cut-off one says there is more. */
export function FilmPicker({ value, sample, onChange }: FilmPickerProps) {
  const name = useId();
  const negatives = useRef<HTMLDivElement>(null);
  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Film</legend>
      <div className={styles.reel}>
        {(["Earlier", "More"] as const).map((label) => (
          <IconButton
            key={label}
            label={`${label} films`}
            className={styles.arrow}
            data-side={label}
            icon={label === "More" ? <ChevronRight {...ARROW} /> : <ChevronLeft {...ARROW} />}
            onClick={() =>
              negatives.current?.scrollBy({
                left: negatives.current.clientWidth * (label === "More" ? 0.8 : -0.8),
                behavior: "smooth",
              })
            }
          />
        ))}
        <div ref={negatives} className={styles.negatives}>
          {FILM_IDS.map((film) => (
            <label key={film}>
              <input
                type="radio"
                name={name}
                checked={film === value}
                onChange={() => onChange(film)}
              />
              <FilmSwatch film={film} row={sample} className={styles.frame} />
              <span>{filmDetails(film).name}</span>
            </label>
          ))}
        </div>
      </div>
      <p className={styles.character}>{filmDetails(value).character}.</p>
    </fieldset>
  );
}
