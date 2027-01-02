import { duoRoutes } from "./days/duo-routes.ts";
import type { Env } from "./env.ts";
import { heartRoutes } from "./hearts/heart-routes.ts";
import { healthRoutes } from "./http/health-routes.ts";
import { createRouter } from "./http/router.ts";
import { inviteRoutes } from "./invites/invite-routes.ts";
import { ledgerRoutes } from "./ledger/ledger-routes.ts";
import { partyRoutes } from "./parties/party-routes.ts";
import { roomRoutes } from "./rooms/room-routes.ts";
import { switchRoutes } from "./switches/switch-routes.ts";

export { DuoObject } from "./days/duo-object.ts";
export { HeartObject } from "./hearts/heart-object.ts";
export { InviteCodeObject } from "./invites/invite-code-object.ts";
export { LedgerObject } from "./ledger/ledger-object.ts";
export { PartyObject } from "./parties/party-object.ts";
export { RoomObject } from "./rooms/room-object.ts";

export default {
  fetch: createRouter([
    ...roomRoutes,
    ...inviteRoutes,
    ...heartRoutes,
    ...duoRoutes,
    ...partyRoutes,
    ...ledgerRoutes,
    ...switchRoutes,
    ...healthRoutes,
  ]),
} satisfies ExportedHandler<Env>;
