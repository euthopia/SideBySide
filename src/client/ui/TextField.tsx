import { type InputHTMLAttributes, type TextareaHTMLAttributes, useId } from "react";
import styles from "./TextField.module.css";

interface FieldText {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
}

type TextFieldProps = FieldText & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;
type TextAreaProps = FieldText & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">;

/** One line of writing. An error replaces the hint and is announced. */
export function TextField({ label, hint, error, className, ...input }: TextFieldProps) {
  const field = useFieldIds(hint, error);
  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label htmlFor={field.id}>{label}</label>
      <input type="text" {...input} {...field.control} className={styles.control} />
      <FieldNote id={field.noteId} hint={hint} error={error} />
    </div>
  );
}

/** Several lines of writing. */
export function TextArea({ label, hint, error, className, ...textarea }: TextAreaProps) {
  const field = useFieldIds(hint, error);
  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label htmlFor={field.id}>{label}</label>
      <textarea
        rows={4}
        {...textarea}
        {...field.control}
        className={`${styles.control} ${styles.multiline}`}
      />
      <FieldNote id={field.noteId} hint={hint} error={error} />
    </div>
  );
}

function useFieldIds(hint: string | undefined, error: string | undefined) {
  const id = useId();
  const noteId = `${id}-note`;
  return {
    id,
    noteId,
    control: {
      id,
      "aria-describedby": hint || error ? noteId : undefined,
      "aria-invalid": error ? true : undefined,
    },
  };
}

function FieldNote({
  id,
  hint,
  error,
}: {
  readonly id: string;
  readonly hint: string | undefined;
  readonly error: string | undefined;
}) {
  return (
    <p id={id} className={error ? styles.error : styles.hint} aria-live="polite">
      {error ?? hint}
    </p>
  );
}
