import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import type { Sticker } from "../../stickers/index.ts";

interface Touch {
  readonly x: number;
  readonly y: number;
}

interface StickerHandsOptions {
  readonly sticker: Sticker;
  /** The picture's size on screen, for turning a finger's path into a fraction of it. */
  readonly pictureSize: () => { readonly width: number; readonly height: number };
  readonly onBegin: () => void;
  readonly onChange: (to: Partial<Omit<Sticker, "id">>) => void;
  readonly onRemove: () => void;
}

const NUDGE = 0.01;
const GROW = 1.1;
const TURN = 10;

/** One finger drags. Two fingers also size and turn. Every one of those has a key as well. */
export function useStickerHands({
  sticker,
  pictureSize,
  onBegin,
  onChange,
  onRemove,
}: StickerHandsOptions) {
  const touches = useRef(new Map<number, Touch>());
  const start = useRef<{ readonly sticker: Sticker; readonly hold: Hold } | null>(null);
  const hasMoved = useRef(false);

  const restart = () => {
    const hold = holdOf([...touches.current.values()]);
    start.current = hold && { sticker, hold };
  };

  const lift = (event: PointerEvent) => {
    touches.current.delete(event.pointerId);
    if (touches.current.size === 0) hasMoved.current = false;
    restart();
  };

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      restart();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!touches.current.has(event.pointerId) || !start.current) return;
      touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const now = holdOf([...touches.current.values()]);
      if (!now) return;
      if (!hasMoved.current) {
        hasMoved.current = true;
        onBegin();
      }
      const { sticker: from, hold } = start.current;
      const { width, height } = pictureSize();
      onChange({
        x: from.x + (now.x - hold.x) / width,
        y: from.y + (now.y - hold.y) / height,
        ...(hold.reach > 0 && {
          size: (from.size * now.reach) / hold.reach,
          turn: from.turn + now.angle - hold.angle,
        }),
      });
    },
    onPointerUp: lift,
    onPointerCancel: lift,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        return onRemove();
      }
      const to = changeFor(event.key, sticker);
      if (!to) return;
      event.preventDefault();
      onBegin();
      onChange(to);
    },
  };
}

/** What the arrow keys, plus, minus and the square brackets do. */
function changeFor(key: string, { x, y, size, turn }: Sticker): Partial<Sticker> | undefined {
  switch (key) {
    case "ArrowLeft":
      return { x: x - NUDGE };
    case "ArrowRight":
      return { x: x + NUDGE };
    case "ArrowUp":
      return { y: y - NUDGE };
    case "ArrowDown":
      return { y: y + NUDGE };
    case "+":
    case "=":
      return { size: size * GROW };
    case "-":
      return { size: size / GROW };
    case "]":
      return { turn: turn + TURN };
    case "[":
      return { turn: turn - TURN };
  }
}

interface Hold extends Touch {
  /** How far apart two fingers are. 0 with one. */
  readonly reach: number;
  readonly angle: number;
}

function holdOf([first, second]: readonly Touch[]): Hold | null {
  if (!first) return null;
  if (!second) return { ...first, reach: 0, angle: 0 };
  const [dx, dy] = [second.x - first.x, second.y - first.y];
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    reach: Math.hypot(dx, dy),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
