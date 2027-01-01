import { json } from "./errors.ts";
import { type Route, type RouteContext, route } from "./router.ts";

/** Which release is running here. Deploys wait for this answer before they call themselves done. */
async function health({ env }: RouteContext): Promise<Response> {
  return json({ environment: env.ENVIRONMENT, version: env.VERSION, commit: env.COMMIT });
}

export const healthRoutes: readonly Route[] = [route("GET", "/api/health", health)];
