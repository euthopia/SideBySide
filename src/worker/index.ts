import type { Env } from "./env.ts";
import { healthRoutes } from "./http/health-routes.ts";
import { createRouter } from "./http/router.ts";
import { inviteRoutes } from "./invites/invite-routes.ts";
import { ledgerRoutes } from "./ledger/ledger-routes.ts";
import { roomRoutes } from "./rooms/room-routes.ts";

export { InviteCodeObject } from "./invites/invite-code-object.ts";
export { LedgerObject } from "./ledger/ledger-object.ts";
export { RoomObject } from "./rooms/room-object.ts";

export default {
  fetch: createRouter([...roomRoutes, ...inviteRoutes, ...ledgerRoutes, ...healthRoutes]),
} satisfies ExportedHandler<Env>;
