import { dayOn } from "@shared/days/calendar.ts";
import { useState } from "react";
import { Link, Redirect } from "wouter";
import { PlacesBar } from "../../app/PlacesBar.tsx";
import { organisedParties } from "../../party/index.ts";
import { RestingScreen, useIsOn } from "../../switches/index.ts";
import { Button, Screen } from "../../ui/index.ts";
import { PlanParty } from "./PlanParty.tsx";
import styles from "./party.module.css";
import { PLAN_ANOTHER, WEDDING } from "./words.ts";

/** Every party organised from this device, or how to plan one. */
export default function PartiesScreen() {
  const [parties] = useState(() => organisedParties.current());
  const [planning, setPlanning] = useState(
    parties.length === 0 || [PLAN_ANOTHER, WEDDING].includes(window.location.search),
  );
  const canPlan = useIsOn("parties");
  const [only] = parties;

  if (planning) {
    return canPlan ? <PlanParty today={dayOn(new Date())} /> : <RestingScreen what="Parties" />;
  }
  if (parties.length === 1 && only) return <Redirect to={`/party/${only.id}`} replace />;
  return (
    <Screen
      title="Your parties"
      bar={<PlacesBar />}
      actions={
        canPlan && (
          <Button variant="secondary" onClick={() => setPlanning(true)}>
            Plan another party
          </Button>
        )
      }
    >
      <ul className={styles.parties}>
        {parties.map(({ id, title }) => (
          <li key={id}>
            <Link href={`/party/${id}`}>{title}</Link>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
