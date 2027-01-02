import { FRAME_IDS, type FrameId } from "@shared/booth/vocabulary.ts";
import { useId } from "react";
import { FrameSwatch, frameDetails } from "../../../strip/index.ts";
import styles from "./FramePicker.module.css";

interface FramePickerProps {
  readonly value: FrameId;
  readonly onChange: (frame: FrameId) => void;
  /** One person to a photo, and not two halves. */
  readonly isForOne?: boolean;
}

export function FramePicker({ value, onChange, isForOne = false }: FramePickerProps) {
  const name = useId();
  return (
    <fieldset className={styles.picker}>
      <legend className="visually-hidden">Frame</legend>
      {FRAME_IDS.map((frame) => (
        <label key={frame}>
          <input
            type="radio"
            name={name}
            checked={frame === value}
            onChange={() => onChange(frame)}
          />
          <span className={styles.swatch}>
            <FrameSwatch frame={frame} isForOne={isForOne} className={styles.print} />
          </span>
          <span className={styles.name}>{frameDetails[frame].name}</span>
        </label>
      ))}
    </fieldset>
  );
}
