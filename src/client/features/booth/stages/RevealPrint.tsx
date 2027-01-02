import type { Keepsake } from "../hooks/useKeepsake.ts";
import type { Reveal } from "../hooks/useReveal.ts";
import { Developing } from "./Developing.tsx";
import { PrintedStrip } from "./PrintedStrip.tsx";
import { Printer } from "./Printer.tsx";

interface RevealPrintProps {
  readonly reveal: Reveal;
  /** The single strip, which is what the printer feeds whatever format is chosen later. */
  readonly stripUrl: string | null;
  readonly keepsake: Keepsake;
  readonly alt: string;
  readonly playSound: () => () => void;
}

const SHAPES = {
  sheet: "twice on one sheet",
  square: "two by two",
  cover: "on the front of a magazine",
  postcard: "on a postcard",
  gif: "one photo after another",
  reveal: "two halves coming together",
} as const;

export function RevealPrint({ reveal, stripUrl, keepsake, alt, playSound }: RevealPrintProps) {
  if (!stripUrl) return <Developing />;
  if (reveal.printing) {
    return (
      <Printer
        url={stripUrl}
        alt={alt}
        startsIn={reveal.startsIn}
        playSound={playSound}
        onDone={reveal.finish}
      />
    );
  }
  const { format, picture } = keepsake;
  // The strip stays on show until the other print is ready.
  const isReady = format !== "strip" && picture.status === "ready" && picture.url;
  return isReady ? (
    <PrintedStrip
      key={format}
      url={picture.url}
      alt={`${alt}, ${SHAPES[format]}`}
      format={format}
    />
  ) : (
    <PrintedStrip key="strip" url={stripUrl} alt={alt} format="strip" />
  );
}
