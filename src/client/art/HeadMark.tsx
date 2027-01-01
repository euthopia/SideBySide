import { GUIDE_BOX, HEAD } from "./seam-poses.ts";

interface HeadMarkProps {
  /** Centre of the head, in frame heights from the top left of this picture. */
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  /** Width over height of the picture it lies on. */
  readonly aspect: number;
  /** Someone is on it: the dots join up. */
  readonly isMet: boolean;
  readonly className?: string | undefined;
}

/** Where to put your head. Decorative: the coach says the same in words. */
export function HeadMark({ x, y, tilt, aspect, isMet, className }: HeadMarkProps) {
  const { height } = GUIDE_BOX;
  const centre = { x: x * height, y: y * height };
  return (
    <svg
      className={className}
      viewBox={`0 0 ${aspect * height} ${height}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <ellipse
        cx={centre.x}
        cy={centre.y}
        {...HEAD}
        transform={`rotate(${tilt} ${centre.x} ${centre.y})`}
        strokeDasharray={isMet ? undefined : "0.1 7"}
      />
    </svg>
  );
}
