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
  return format === "sheet" && picture.url ? (
    <PrintedStrip url={picture.url} alt={`${alt}, twice on one sheet`} wide />
  ) : (
    <PrintedStrip url={stripUrl} alt={alt} wide={false} />
  );
}
