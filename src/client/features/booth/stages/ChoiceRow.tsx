import { type ReactNode, useId } from "react";
import styles from "./ChoiceRow.module.css";

interface ChoiceRowProps<T extends string | number> {
  readonly legend: string;
  /** Hides the legend on screen where the options explain themselves. */
  readonly legendHidden?: boolean;
  readonly options: readonly { readonly value: T; readonly label: ReactNode }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
}

/** A few short options side by side, one chosen. */
export function ChoiceRow<T extends string | number>({
  legend,
  legendHidden = false,
  options,
  value,
  onChange,
}: ChoiceRowProps<T>) {
  const name = useId();
  return (
    <fieldset className={styles.choice}>
      <legend className={legendHidden ? "visually-hidden" : undefined}>{legend}</legend>
      <div className={styles.options}>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
