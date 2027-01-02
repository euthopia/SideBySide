import { type PointerEvent, useRef } from "react";

/** Less than this is a finger being put down, not a slide. */
const SLACK = 6;

interface SidewaysOptions {
  /** How far the finger is from where it began, in pixels, and how wide the thing under it is. */
  readonly onMove: (distance: number, width: number) => void;
  /** Once the finger is lifted. Null when the slide was taken away, such as by a scroll. */
  readonly onEnd: (distance: number | null, width: number) => void;
}

/** Follows one finger, or a mouse, from side to side. Up and down still scrolls the page. */
export function useSideways({ onMove, onEnd }: SidewaysOptions) {
  const grip = useRef<{ id: number; from: number; isSliding: boolean } | null>(null);
  const slid = useRef(false);

  const end = (event: PointerEvent<HTMLElement>, distance: number | null) => {
    const held = grip.current;
    if (held?.id !== event.pointerId) return;
    grip.current = null;
    if (held.isSliding) onEnd(distance, event.currentTarget.offsetWidth);
  };

  return {
    /** Whether the last touch was a slide, so the click that follows it means nothing. */
    hasSlid: () => slid.current,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0 || grip.current || event.currentTarget.matches(":disabled")) return;
        slid.current = false;
        grip.current = { id: event.pointerId, from: event.clientX, isSliding: false };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const held = grip.current;
        if (held?.id !== event.pointerId) return;
        // The button was let go somewhere out of sight.
        if (event.buttons === 0) return end(event, null);
        const distance = event.clientX - held.from;
        if (!held.isSliding) {
          if (Math.abs(distance) < SLACK) return;
          held.isSliding = true;
          slid.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        onMove(distance, event.currentTarget.offsetWidth);
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) =>
        end(event, event.clientX - (grip.current?.from ?? event.clientX)),
      onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, null),
    },
  };
}
