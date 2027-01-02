import { useCallback, useState } from "react";
import type { Style } from "../../booth/contracts.ts";
import { chosenStyle } from "../../style/index.ts";

const FIRST_LOOK: Style = { film: "cherry-flash", frame: "red-thread" };

/** The style on the bench. It is remembered as it changes, so leaving in any way never loses it. */
export function useChosenStyle(): readonly [Style, (style: Style) => void] {
  const [style, setStyle] = useState(() => chosenStyle.get() ?? FIRST_LOOK);
  const choose = useCallback((next: Style) => {
    chosenStyle.set(next);
    setStyle(next);
  }, []);
  return [style, choose];
}
