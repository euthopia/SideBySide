import { HEART_BOX, HEART_OUTLINE } from "./heart.ts";

interface EnvelopeProps {
  readonly className?: string | undefined;
  /** Goes on the flap, which is the part that moves. */
  readonly flapClassName?: string | undefined;
}

/** A sealed envelope, upright like the half it hides. */
export function Envelope({ className, flapClassName }: EnvelopeProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="200" height="300" fill="var(--blush)" />
      <path d="M0 300 100 165 200 300z" fill="var(--blush-deep)" opacity="0.55" />
      <path d="M0 40v260l100-135zM200 40v260L100 165z" fill="var(--blush-deep)" opacity="0.3" />
      <g className={flapClassName}>
        <path d="M0 0h200v60L100 190 0 60z" fill="var(--blush-deep)" />
        <circle cx="100" cy="176" r="30" fill="var(--cherry)" />
        <g
          transform={`translate(${100 - 17} ${178 - (17 * HEART_BOX.height) / HEART_BOX.width}) scale(${34 / HEART_BOX.width})`}
        >
          <path d={HEART_OUTLINE} fill="var(--on-cherry)" />
        </g>
      </g>
    </svg>
  );
}
