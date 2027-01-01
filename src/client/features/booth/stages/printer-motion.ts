/**
 * How the strip leaves the printer. A dye printer lays down one picture at a time: it pulls the
 * paper through in small quick steps, rests while the next picture is heated, then goes again.
 * The sound is gated by the same timings, so what is heard is what is seen.
 */
export const PRINT_DURATION_MS = 4000;

const PASSES = 4;
const STEPS_PER_PASS = 9;
/** Share of each pass spent waiting for the next picture. */
const REST = 0.2;
/** Share of each small step spent moving. The remainder is the catch of the gear. */
const PULL = 0.72;

export interface PrintPass {
  /** Fractions of the whole print, 0 to 1. */
  readonly from: number;
  readonly to: number;
}

export const printPasses: readonly PrintPass[] = Array.from({ length: PASSES }, (_, pass) => ({
  from: (pass + REST) / PASSES,
  to: (pass + 1) / PASSES,
}));

/** Keyframes that bring a strip from fully inside the slot to fully out. Transform only. */
export function printKeyframes(): Keyframe[] {
  const steps = printPasses.flatMap((pass, passIndex) =>
    Array.from({ length: STEPS_PER_PASS }, (_, step) => {
      const length = (pass.to - pass.from) / STEPS_PER_PASS;
      const start = pass.from + step * length;
      const paperOut = (passIndex + (step + 1) / STEPS_PER_PASS) / PASSES;
      const paperBefore = paperOut - 1 / (PASSES * STEPS_PER_PASS);
      return [feed(start, paperBefore), feed(start + length * PULL, paperOut)];
    }).flat(),
  );
  return [feed(0, 0), ...steps, feed(1, 1)];
}

const feed = (offset: number, paperOut: number): Keyframe => ({
  offset,
  transform: `translate3d(0, ${((paperOut - 1) * 100).toFixed(3)}%, 0)`,
});
