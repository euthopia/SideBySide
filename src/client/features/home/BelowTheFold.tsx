import { HowItWorks } from "./HowItWorks.tsx";
import { StripLine } from "./StripLine.tsx";
import { Ways } from "./Ways.tsx";
import { WhoElse } from "./WhoElse.tsx";

/** Everything past the first screen, which loads after it. */
export default function BelowTheFold() {
  return (
    <>
      <Ways />
      <StripLine />
      <HowItWorks />
      <WhoElse />
    </>
  );
}
