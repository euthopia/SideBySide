import { type CSSProperties, type PointerEvent, useRef, useState } from "react";
import styles from "./PeelSticker.module.css";

interface PeelStickerProps {
  readonly picture: string;
  /** Where it is stuck to begin with. */
  readonly className?: string | undefined;
}

/** A sticker that can be peeled off and put down anywhere. Only for fun, so it says nothing aloud. */
export function PeelSticker({ picture, className }: PeelStickerProps) {
  const [at, setAt] = useState({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const from = useRef({ x: 0, y: 0 });
  const letGo = () => setHeld(false);
  return (
    <div
      className={[styles.sticker, className].filter(Boolean).join(" ")}
      data-held={held || undefined}
      style={{ "--dx": `${at.x}px`, "--dy": `${at.y}px` } as CSSProperties}
      aria-hidden
      onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        from.current = { x: event.clientX - at.x, y: event.clientY - at.y };
        setHeld(true);
      }}
      onPointerMove={({ clientX, clientY }) => {
        if (held) setAt({ x: clientX - from.current.x, y: clientY - from.current.y });
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      {/* The photos behind it come first. */}
      <img src={picture} alt="" loading="lazy" fetchPriority="low" draggable={false} />
    </div>
  );
}
