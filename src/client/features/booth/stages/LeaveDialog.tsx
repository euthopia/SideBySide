import type { ReactNode } from "react";
import { Button, Dialog } from "../../../ui/index.ts";

interface LeaveDialogProps {
  readonly open: boolean;
  /** Left out, it is about leaving the booth. */
  readonly title?: string;
  readonly stay?: string;
  readonly leave?: string;
  readonly children: ReactNode;
  readonly onStay: () => void;
  readonly onLeave: () => void;
}

export function LeaveDialog({
  open,
  title = "Leave the booth?",
  stay = "Stay",
  leave = "Leave",
  children,
  onStay,
  onLeave,
}: LeaveDialogProps) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onStay}
      actions={
        <>
          <Button onClick={onStay}>{stay}</Button>
          <Button variant="secondary" onClick={onLeave}>
            {leave}
          </Button>
        </>
      }
    >
      <p>{children}</p>
    </Dialog>
  );
}
