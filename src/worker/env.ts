/** Secrets that may be unset. The bindings themselves are typed from cloudflare.config.ts. */
declare global {
  namespace Cloudflare {
    interface Env {
      /** Cloudflare Realtime TURN. Without both, calls fall back to STUN only. */
      TURN_KEY_ID?: string;
      TURN_KEY_API_TOKEN?: string;
      /** Opens the owner's desk. Missing or under 20 characters, and the desk does not exist. */
      ADMIN_TOKEN?: string;
    }
  }
}

export type Env = Cloudflare.Env;
