import { Smartphone } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { Button, CopyButton, Dialog } from "../../ui/index.ts";
import styles from "./CarryOnByPhone.module.css";

const QrCode = lazy(() => import("./QrCode.tsx"));

interface CarryOnByPhoneProps {
  /** The address that brings this exact place along. It may hold a key, so it is only ever drawn here. */
  readonly url: string;
  readonly label?: string;
  readonly variant?: "primary" | "secondary" | "quiet";
}

/** Shows a code to scan, so someone at a computer can carry on where they are, on their own phone. */
export function CarryOnByPhone({
  url,
  label = "Continue on my phone",
  variant = "primary",
}: CarryOnByPhoneProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        icon={<Smartphone size={20} strokeWidth={1.5} aria-hidden />}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <Dialog open={open} title="Scan this with your phone" onClose={() => setOpen(false)}>
        <div className={styles.code}>
          <Suspense>
            <QrCode text={url} label="A code for your phone’s camera" />
          </Suspense>
        </div>
        <p>
          Point your phone’s camera at it and open the link. You’ll carry on right where you are.
        </p>
        <p className={styles.soft}>It’s only for you. Anyone who scans it takes your place.</p>
        <CopyButton text={url} label="Copy the link instead" variant="quiet" />
      </Dialog>
    </>
  );
}

/** A phone has no use for a code on its own screen. */
export const isAtComputer = (): boolean => window.matchMedia("(pointer: fine)").matches;
