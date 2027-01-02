import {
  BookOpen,
  Columns2,
  Film,
  Grid2x2,
  Images,
  Mailbox,
  RectangleVertical,
} from "lucide-react";
import { type ReactNode, useId } from "react";
import type { PrintFormat } from "../hooks/useKeepsake.ts";
import styles from "./FormatPicker.module.css";

const ICON = { size: 22, strokeWidth: 1.5, "aria-hidden": true } as const;

const FORMATS: Readonly<Record<PrintFormat, { readonly icon: ReactNode; readonly label: string }>> =
  {
    strip: { icon: <RectangleVertical {...ICON} />, label: "Strip" },
    sheet: { icon: <Columns2 {...ICON} />, label: "2 strips" },
    square: { icon: <Grid2x2 {...ICON} />, label: "Square" },
    cover: { icon: <BookOpen {...ICON} />, label: "Cover" },
    postcard: { icon: <Mailbox {...ICON} />, label: "Postcard" },
    gif: { icon: <Images {...ICON} />, label: "GIF" },
    reveal: { icon: <Film {...ICON} />, label: "Video" },
  };

interface FormatPickerProps {
  readonly formats: readonly PrintFormat[];
  readonly value: PrintFormat;
  readonly onChange: (format: PrintFormat) => void;
}

/** Every way to keep it, in one place. The picture on show changes with the choice. */
export function FormatPicker({ formats, value, onChange }: FormatPickerProps) {
  const name = useId();
  return (
    <fieldset className={styles.formats}>
      <legend className="visually-hidden">How to keep it</legend>
      {formats.map((format) => (
        <label key={format}>
          <input
            type="radio"
            name={name}
            checked={format === value}
            onChange={() => onChange(format)}
          />
          {FORMATS[format].icon}
          <span>{FORMATS[format].label}</span>
        </label>
      ))}
    </fieldset>
  );
}
