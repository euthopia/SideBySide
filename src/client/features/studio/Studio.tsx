import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import left from "../../assets/hero-left.webp";
import right from "../../assets/hero-right.webp";
import type { StripRow, Style } from "../../booth/contracts.ts";
import { createStripRenderer } from "../../strip/index.ts";
import { chosenStyle, styleName } from "../../style/index.ts";
import { useIsOn } from "../../switches/index.ts";
import { Button } from "../../ui/index.ts";
import { useRendered } from "../booth/hooks/useRendered.ts";
import { FilmPicker } from "../booth/stages/FilmPicker.tsx";
import { FramePicker } from "../booth/stages/FramePicker.tsx";
import { SendStyle } from "./SendStyle.tsx";
import styles from "./Studio.module.css";

const FIRST_LOOK: Style = { film: "cherry-flash", frame: "red-thread" };

/** Every film on every paper, on two people who are already here, before anyone is invited. */
export default function Studio({ initial = FIRST_LOOK }: { readonly initial?: Style }) {
  const [, navigate] = useLocation();
  const [style, setStyle] = useState(initial);
  const hasFilms = useIsOn("films");
  const sample = useSample();
  const look = useMemo<Style>(
    () => (hasFilms ? style : { ...style, film: "original" }),
    [hasFilms, style],
  );
  const print = useSamplePrint(sample, look);

  const startWith = (path: string) => {
    chosenStyle.set(look);
    navigate(path);
  };

  return (
    <div className={styles.studio}>
      <div className={styles.print} aria-busy={print.status === "drawing"}>
        {print.url && <img src={print.url} alt={`Two people on one print, ${styleName(look)}`} />}
      </div>
      <div className={styles.choices} data-theme="paper">
        {hasFilms && sample && (
          <FilmPicker
            value={look.film}
            sample={sample}
            onChange={(film) => setStyle((current) => ({ ...current, film }))}
          />
        )}
        <div className={styles.papers}>
          <h3>Paper</h3>
          <FramePicker
            value={look.frame}
            onChange={(frame) => setStyle((current) => ({ ...current, frame }))}
          />
        </div>
        <div className={styles.actions}>
          <Button onClick={() => startWith("/invite")}>Use it with someone</Button>
          <Button variant="secondary" onClick={() => startWith("/solo")}>
            Use it on this phone
          </Button>
          <SendStyle style={look} variant="quiet" />
        </div>
      </div>
    </div>
  );
}

/** The two halves as files, which is how the printer takes them. */
function useSample(): StripRow | null {
  const [sample, setSample] = useState<StripRow | null>(null);
  useEffect(() => {
    let isGone = false;
    Promise.all([left, right].map(async (address) => (await fetch(address)).blob())).then(
      ([first, second]) => {
        if (!isGone && first && second) setSample({ kind: "split", left: first, right: second });
      },
      () => undefined,
    );
    return () => {
      isGone = true;
    };
  }, []);
  return sample;
}

function useSamplePrint(sample: StripRow | null, style: Style) {
  const [renderer] = useState(createStripRenderer);
  const draw = useMemo(
    () =>
      sample &&
      (() =>
        renderer.card({
          ...style,
          rows: [sample],
          date: null,
          places: ["Kuala Lumpur", "London"],
          distance: null,
          firstStrip: false,
        })),
    [renderer, sample, style],
  );
  return useRendered(draw);
}
