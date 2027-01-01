import { HEART_BOX, HEART_STROKES } from "./heart.ts";

interface HeartMarkProps {
  readonly className?: string | undefined;
}

/** The two-stroke heart. Takes the text colour and, by default, the text size. */
export function HeartMark({ className }: HeartMarkProps) {
  return (
    <svg
      className={className}
      width="1em"
      height="0.92em"
      viewBox={`0 0 ${HEART_BOX.width} ${HEART_BOX.height}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="9"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {HEART_STROKES.map((stroke) => (
        <path key={stroke} d={stroke} />
      ))}
    </svg>
  );
}
