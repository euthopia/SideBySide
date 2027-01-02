import { findCity, searchCities } from "@shared/booth/cities.ts";
import { X } from "lucide-react";
import { type KeyboardEvent, useId, useState } from "react";
import { IconButton } from "../../../ui/index.ts";
import styles from "./CityField.module.css";

const MAX_RESULTS = 5;

interface CityFieldProps {
  readonly label: string;
  readonly hint: string;
  readonly value: string | null;
  readonly onChange: (city: string | null) => void;
}

/** Type a city and pick it from the list. Nothing is looked up from the device's location. */
export function CityField({ label, hint, value, onChange }: CityFieldProps) {
  const id = useId();
  const chosen = value === null ? null : findCity(value);

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {chosen ? (
        <div className={styles.chosen}>
          <output id={id}>{chosen.name}</output>
          <IconButton
            label={`Remove ${chosen.name}`}
            icon={<X size={20} strokeWidth={1.5} aria-hidden />}
            onClick={() => onChange(null)}
          />
        </div>
      ) : (
        <CitySearch id={id} hint={hint} onChoose={onChange} />
      )}
    </div>
  );
}

interface CitySearchProps {
  readonly id: string;
  readonly hint: string;
  readonly onChoose: (city: string) => void;
}

function CitySearch({ id, hint, onChoose }: CitySearchProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = searchCities(query, MAX_RESULTS);
  const listId = `${id}-results`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const onKeyDown = (event: KeyboardEvent) => {
    const highlighted = results[active];
    if (!highlighted) return;
    if (event.key === "Enter") onChoose(highlighted.id);
    else if (event.key === "ArrowDown") setActive((active + 1) % results.length);
    else if (event.key === "ArrowUp") setActive((active - 1 + results.length) % results.length);
    else if (event.key === "Escape") setQuery("");
    else return;
    event.preventDefault();
  };

  /** Typed in full, or as good as. Somebody who goes on from here expects it to be on the strip. */
  const settle = () => {
    const meant = results.filter(({ name }) => name.toLowerCase() === query.trim().toLowerCase());
    const [only] = results.length === 1 ? results : meant;
    if (only) onChoose(only.id);
  };

  return (
    <>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        enterKeyHint="done"
        aria-autocomplete="list"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-activedescendant={results.length > 0 ? optionId(active) : undefined}
        aria-describedby={`${id}-hint`}
        value={query}
        onChange={(event) => {
          setQuery(event.currentTarget.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        onBlur={settle}
      />
      <div id={listId} role="listbox" aria-label="Matching cities" className={styles.results}>
        {results.map((city, index) => (
          <button
            key={city.id}
            id={optionId(index)}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={index === active}
            // Pressing one is not leaving the field.
            onPointerDown={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChoose(city.id)}
          >
            {city.name} <span>{city.country}</span>
          </button>
        ))}
      </div>
      <p id={`${id}-hint`} role="status" className={styles.hint}>
        {query.trim() && results.length === 0
          ? "No match. Try the nearest large city, or leave it out."
          : hint}
      </p>
    </>
  );
}
