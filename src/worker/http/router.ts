import type { Env } from "../env.ts";
import { errorResponse, HttpError } from "./errors.ts";
import { assertSameOrigin, assertWithinLimit } from "./request.ts";

export interface RouteContext {
  readonly request: Request;
  readonly env: Env;
  readonly params: Readonly<Record<string, string | undefined>>;
  readonly waitUntil: (work: Promise<unknown>) => void;
}

type Limiter = "CREATE_LIMITER" | "INVITE_LIMITER" | "EVENT_LIMITER" | "PARTY_LIMITER";

export interface Route {
  readonly method: "GET" | "POST" | "PUT" | "DELETE";
  readonly pattern: URLPattern;
  readonly limiter: Limiter | null;
  readonly handle: (context: RouteContext) => Promise<Response>;
}

export function route(
  method: Route["method"],
  pathname: string,
  handle: Route["handle"],
  limiter: Limiter | null = null,
): Route {
  return { method, pattern: new URLPattern({ pathname }), limiter, handle };
}

export function createRouter(routes: readonly Route[]) {
  return async (request: Request, env: Env, ctx: ExecutionContext): Promise<Response> => {
    try {
      assertSameOrigin(request);
      for (const { method, pattern, limiter, handle } of routes) {
        const match = method === request.method && pattern.exec(request.url);
        if (!match) continue;
        if (limiter) await assertWithinLimit(request, env[limiter]);
        const waitUntil = (work: Promise<unknown>) => ctx.waitUntil(work);
        return await handle({ request, env, params: match.pathname.groups, waitUntil });
      }
      throw new HttpError(404, "not-found");
    } catch (error) {
      if (error instanceof HttpError) return errorResponse(error);
      console.error("Unexpected API failure", error);
      return errorResponse(new HttpError(500, "unexpected"));
    }
  };
}
