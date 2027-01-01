import { environmentFromArgument } from "../environments.ts";
import { deploymentsOf, serve } from "./cloudflare.ts";

/** `pnpm rollback production [version id]`. Without an id, returns to the deployment before this one. */
const { worker, domain } = environmentFromArgument(process.argv[2]);
const chosen = process.argv[3];

const target = chosen ? [{ version_id: chosen, percentage: 100 }] : deploymentsOf(worker)[1];
if (!target) throw new Error(`${worker} has no earlier deployment to return to`);

serve(worker, target);
console.log(`https://${domain} now serves ${target.map((part) => part.version_id).join(", ")}`);
