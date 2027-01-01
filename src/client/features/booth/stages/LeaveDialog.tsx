import type { ReactNode } from "react";
import { Button, Dialog } from "../../../ui/index.ts";

interface LeaveDialogProps {
  readonly open: boolean;
  readonly children: ReactNode;
  readonly onStay: () => void;
  readonly onLeave: () => void;
}

export function LeaveDialog({ open, children, onStay, onLeave }: LeaveDialogProps) {
  return (
    <Dialog
      open={open}
      title="Leave the booth?"
      onClose={onStay}
      actions={
        <>
          <Button onClick={onStay}>Stay</Button>
          <Button variant="secondary" onClick={onLeave}>
            Leave
          </Button>
        </>
      }
    >
      <p>{children}</p>
    </Dialog>
  );
}
