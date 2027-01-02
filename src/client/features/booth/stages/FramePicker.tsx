import { FRAMES_ON_OFFER, type FrameId } from "@shared/booth/vocabulary.ts";
import { useId } from "react";
import { FrameSwatch, frameDetails } from "../../../strip/index.ts";
import styles from "./FramePicker.module.css";

interface FramePickerProps {
  readonly value: FrameId;
  readonly onChange: (frame: FrameId) => void;
}

export function FramePicker({ value, onChange }: FramePickerProps) {
  const name = useId();
  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Frame</legend>
      {FRAMES_ON_OFFER.map((frame) => (
        <label key={frame}>
          <input
            type="radio"
            name={name}
            checked={frame === value}
            onChange={() => onChange(frame)}
          />
          <span className={styles.swatch}>
            <FrameSwatch frame={frame} className={styles.print} />
          </span>
          <span className={styles.name}>{frameDetails[frame].name}</span>
        </label>
      ))}
    </fieldset>
  );
}
