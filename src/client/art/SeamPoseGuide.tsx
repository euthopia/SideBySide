import type { SeamPose } from "@shared/booth/prompts.ts";
import { GUIDE_BOX, HEAD, POSE_DRAWINGS, type PoseDrawing } from "./seam-poses.ts";

export interface SeamPoseGuideProps {
  readonly pose: SeamPose;
  /** One half to lay over that person's viewfinder, or both for a whole frame. */
  readonly side: "left" | "right" | "both";
  readonly className?: string | undefined;
}

const { width, height, seamX } = GUIDE_BOX;
const VIEW_BOXES = {
  left: `0 0 ${seamX} ${height}`,
  right: `${seamX} 0 ${seamX} ${height}`,
  both: `0 0 ${width} ${height}`,
} as const;
const MIRRORED = `translate(${width} 0) scale(-1 1)`;

/** Line drawing of a pose that meets at the seam. Decorative: the prompt says the same in words. */
export function SeamPoseGuide({ pose, side, className }: SeamPoseGuideProps) {
  const drawing = POSE_DRAWINGS[pose];
  return (
    <svg
      className={className}
      viewBox={VIEW_BOXES[side]}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <HalfPose drawing={drawing} />
      <g transform={MIRRORED}>
        <HalfPose drawing={drawing} />
      </g>
      <Strokes paths={drawing.shared ?? []} />
    </svg>
  );
}

function HalfPose({ drawing: { head, hand, handTransform } }: { readonly drawing: PoseDrawing }) {
  return (
    <>
      <ellipse
        cx={head.x}
        cy={head.y}
        rx={HEAD.rx}
        ry={HEAD.ry}
        transform={`rotate(${head.tilt} ${head.x} ${head.y})`}
        strokeDasharray="0.1 7"
      />
      <g transform={handTransform}>
        <Strokes paths={hand} />
      </g>
    </>
  );
}

function Strokes({ paths }: { readonly paths: readonly string[] }) {
  return paths.map((path) => <path key={path} d={path} />);
}
