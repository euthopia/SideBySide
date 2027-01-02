import { lazy, Suspense } from "react";

/** A code is a convenience, and the link is always beside it. So it may fail, and nothing else with it. */
const QrCode = lazy(() => import("./QrCode.tsx").catch(() => ({ default: NoCode })));

interface CodeProps {
  readonly text: string;
  readonly label: string;
}

/** A QR code, drawn once it is needed. */
export function Code(props: CodeProps) {
  return (
    <Suspense>
      <QrCode {...props} />
    </Suspense>
  );
}

const NoCode = (_: CodeProps) => <p>The code didn’t load. Use the link instead.</p>;
