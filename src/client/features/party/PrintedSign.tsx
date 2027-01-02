import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import { PartySign } from "./PartySign.tsx";
import styles from "./PrintedSign.module.css";

/** What comes out of the printer in place of the page: the sign, as large as the paper. */
export const PrintedSign = (props: ComponentProps<typeof PartySign>) =>
  createPortal(
    <div className={styles.paper}>
      <PartySign {...props} />
    </div>,
    document.body,
  );
