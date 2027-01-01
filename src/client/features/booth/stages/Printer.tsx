import { useEffect, useRef } from "react";
import { Wordmark } from "../../../art/index.ts";
import { Button } from "../../../ui/index.ts";
import { useReducedMotion } from "../hooks/useMediaQuery.ts";
import styles from "./Printer.module.css";
import { PRINT_DURATION_MS, printKeyframes } from "./printer-motion.ts";

const FADE_MS = 600;

interface PrinterProps {
  readonly url: string;
  readonly alt: string;
  /** Milliseconds until the paper should start. */
  readonly startsIn: () => number;
  /** Starts the motor sound and returns a way to stop it. */
  readonly playSound: () => () => void;
  readonly onDone: () => void;
}

/** The strip feeding out of the machine. Everyone's strip starts at the same moment. */
export function Printer({ url, alt, startsIn, playSound, onDone }: PrinterProps) {
  const paper = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const strip = paper.current;
    if (!strip) return;
    const wait = startsIn();
    const run = reducedMotion
      ? strip.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: FADE_MS,
          delay: wait,
          fill: "both",
        })
      : strip.animate(printKeyframes(), {
          duration: PRINT_DURATION_MS,
          delay: wait,
          fill: "both",
        });

    let stopSound: (() => void) | undefined;
    const startSound = () => {
      if (!reducedMotion) stopSound = playSound();
    };
    const soundTimer = setTimeout(startSound, wait);

    run.onfinish = onDone;
    return () => {
      clearTimeout(soundTimer);
      stopSound?.();
      run.onfinish = null;
      run.cancel();
    };
  }, [reducedMotion, startsIn, playSound, onDone]);

  return (
    <div className={styles.printer}>
      <div className={styles.machine} data-theme="paper" aria-hidden>
        <span className={styles.brand}>
          <Wordmark />
        </span>
        <span className={styles.lamp} />
        <span className={styles.slot} />
      </div>
      <div className={styles.mouth}>
        <div ref={paper} className={styles.paper}>
          <img src={url} alt={alt} width={1080} height={3240} />
        </div>
        <span className={styles.shade} aria-hidden />
      </div>
      <Button variant="quiet" className={styles.skip} onClick={onDone}>
        Skip
      </Button>
      <p className="visually-hidden" role="status">
        Your strip is printing
      </p>
    </div>
  );
}
