import { SWITCHES, type SwitchBoard, type SwitchName } from "@shared/switches.ts";
import { useState } from "react";
import { setSwitch } from "../../api/desk.ts";
import { InlineNotice } from "../../ui/index.ts";
import { SwitchRow } from "../booth/stages/SwitchRow.tsx";
import styles from "./desk.module.css";

const LABELS: Readonly<Record<SwitchName, string>> = {
  hearts: "Finish My Heart",
  days: "Day by Day",
  parties: "Parties",
  films: "Films",
  "secret-pose": "Secret Pose",
  gif: "GIFs",
  reveal: "Strip videos",
  coach: "Pose coach",
  "touch-up": "Touch-up",
};

interface SwitchesProps {
  readonly password: string;
  readonly initial: SwitchBoard;
}

export function Switches({ password, initial }: SwitchesProps) {
  const [board, setBoard] = useState(initial);
  const [failed, setFailed] = useState<SwitchName | null>(null);

  const change = (name: SwitchName, on: boolean) => {
    setFailed(null);
    setSwitch(password, name, on).then(setBoard, () => setFailed(name));
  };

  return (
    <section className={styles.section} aria-labelledby="switches-title">
      <h2 id="switches-title">Switches</h2>
      <p>
        Turn an extra off if it misbehaves. New visitors stop seeing it within a minute, and
        anything already started still works.
      </p>
      <div>
        {SWITCHES.map((name) => (
          <SwitchRow
            key={name}
            label={LABELS[name]}
            checked={!board.off.includes(name)}
            onChange={(on) => change(name, on)}
          />
        ))}
      </div>
      {failed && (
        <InlineNotice tone="problem">
          {LABELS[failed]} didn’t change. Check your connection and try again.
        </InlineNotice>
      )}
    </section>
  );
}
