import { FILMS_ON_OFFER, type FilmId } from "@shared/booth/vocabulary.ts";
import { useId } from "react";
import type { StripRow } from "../../../booth/contracts.ts";
import { FilmSwatch, filmDetails } from "../../../strip/index.ts";
import styles from "./FilmPicker.module.css";

interface FilmPickerProps {
  readonly value: FilmId;
  /** Shown in every film, like a contact sheet. */
  readonly sample: StripRow;
  readonly onChange: (film: FilmId) => void;
}

/** A strip of negatives to choose from. It swipes, and the cut-off one says there is more. */
export function FilmPicker({ value, sample, onChange }: FilmPickerProps) {
  const name = useId();
  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Film</legend>
      <div className={styles.negatives}>
        {FILMS_ON_OFFER.map((film) => (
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
      <p className={styles.character}>{filmDetails(value).character}.</p>
    </fieldset>
  );
}
