import { createSoloSession } from "../../solo/index.ts";
import { chosenStyle, styleInSearch } from "../../style/index.ts";
import { LoadingScreen } from "../../ui/index.ts";
import { SoloRoom } from "./SoloRoom.tsx";
import { useSoloSession } from "./useSoloSession.ts";

/** Where the home page sends somebody who is on their own. */
const FOUR_SIDES = "/solo/four-sides";

const sessionForAddress = () =>
  createSoloSession({
    style: styleInSearch(window.location.search) ?? chosenStyle.get() ?? undefined,
    mood: window.location.pathname === FOUR_SIDES ? "four-sides" : undefined,
  });

export default function SoloBooth() {
  const session = useSoloSession(sessionForAddress);
  return session ? (
    <SoloRoom session={session} />
  ) : (
    <LoadingScreen title="Opening the booth" inBooth />
  );
}
