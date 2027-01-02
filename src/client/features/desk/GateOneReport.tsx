import type { DailyCount } from "@shared/ledger/protocol.ts";
import styles from "./desk.module.css";
import { type GateOne, gateOne, type Measure } from "./gate-one.ts";

const VERDICTS: Readonly<Record<GateOne["verdict"], string>> = {
  open: "Too early to say. Keep inviting people.",
  passed: "Passed. The PRD’s next step is five real events, before building Party Booth.",
  missed: "Missed. Repair the weaker number below before building anything new.",
};

const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });

export function GateOneReport({ counts }: { readonly counts: readonly DailyCount[] }) {
  const { finishedRooms, roomsToJudge, completion, sharing, verdict } = gateOne(counts);
  return (
    <section className={styles.section} aria-labelledby="gate-title">
      <h2 id="gate-title">Ready to grow?</h2>
      <p>{VERDICTS[verdict]}</p>
      <dl className={styles.measures}>
        <div>
          <dt>Finished live rooms</dt>
          <dd>
            <strong>{finishedRooms}</strong> of {roomsToJudge} needed
          </dd>
        </div>
        <Share name="Finish once both are in" measure={completion} />
        <Share name="Share after finishing" measure={sharing} />
      </dl>
      <p className={styles.soft}>
        Only rooms where someone allowed counting before both people arrived are in here, so the
        real totals are higher.
      </p>
    </section>
  );
}

function Share({ name, measure }: { readonly name: string; readonly measure: Measure }) {
  const { reached, outOf, rate, floor } = measure;
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        <strong>{rate === null ? "None yet" : percent.format(rate)}</strong>{" "}
        {rate !== null && `(${reached} of ${outOf}), `}at least {percent.format(floor)} needed
      </dd>
    </div>
  );
}
