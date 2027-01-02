import { OUTLINE_SIZE, outlineOf } from "./pose-outlines.ts";

interface PoseOutlineProps {
  readonly promptId: string;
  readonly className?: string | undefined;
}

/** One person in the pose, to step into. Decorative: the prompt says the same in words. */
export function PoseOutline({ promptId, className }: PoseOutlineProps) {
  const outline = outlineOf(promptId);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${OUTLINE_SIZE} ${OUTLINE_SIZE}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* White lines vanish on a bright wall without a darker edge. */}
      <path d={outline} stroke="#211c1b" strokeOpacity="0.45" strokeWidth="9" />
      <path d={outline} stroke="#fffbf4" strokeWidth="5" />
    </svg>
  );
}
