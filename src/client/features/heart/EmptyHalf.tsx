import { HalfMessage } from "../booth/stages/Viewfinder.tsx";

/** Where the other half will go. The words make way while an outline is drawn there. */
export const EmptyHalf = ({ outlined }: { readonly outlined: boolean }) => (
  <HalfMessage>{!outlined && "Their half goes here"}</HalfMessage>
);
