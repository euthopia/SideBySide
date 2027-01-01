import { DurableObject } from "cloudflare:workers";
import type { FunnelEvent, reportSchema } from "@shared/room/protocol.ts";
import type { InferOutput } from "valibot";
import type { Env } from "../env.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
const REPORT_RETENTION_MS = 180 * DAY_MS;

type Report = InferOutput<typeof reportSchema>;
export type DailyCount = { day: string; name: string; mode: string; count: number };
export type FiledReport = {
  id: number;
  filedAt: number;
  reason: string;
  details: string;
  contact: string;
  invite: string;
};
export interface LedgerSummary {
  readonly counts: DailyCount[];
  readonly reports: FiledReport[];
}

/** Anonymous daily counters, and the reports people send us. Never any media. */
export class LedgerObject extends DurableObject<Env> {
  readonly #sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.#sql = ctx.storage.sql;
    this.#sql.exec(`
      CREATE TABLE IF NOT EXISTS daily_counts (
        day TEXT NOT NULL,
        name TEXT NOT NULL,
        mode TEXT NOT NULL,
        count INTEGER NOT NULL,
        PRIMARY KEY (day, name, mode)
      ) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY,
        filed_at INTEGER NOT NULL,
        reason TEXT NOT NULL,
        details TEXT NOT NULL,
        contact TEXT NOT NULL,
        invite TEXT NOT NULL
      );
    `);
  }

  count({ name, mode }: FunnelEvent): void {
    const day = new Date().toISOString().slice(0, 10);
    this.#sql.exec(
      `INSERT INTO daily_counts (day, name, mode, count) VALUES (?, ?, ?, 1)
       ON CONFLICT DO UPDATE SET count = count + 1`,
      day,
      name,
      mode,
    );
  }

  async file({ reason, details, contact, invite }: Report): Promise<void> {
    this.#sql.exec(
      "INSERT INTO reports (filed_at, reason, details, contact, invite) VALUES (?, ?, ?, ?, ?)",
      Date.now(),
      reason,
      details,
      contact,
      invite,
    );
    await this.#schedulePurge();
  }

  summary(): LedgerSummary {
    return {
      counts: this.#sql
        .exec<DailyCount>(
          "SELECT day, name, mode, count FROM daily_counts ORDER BY day, name, mode",
        )
        .toArray(),
      reports: this.#sql
        .exec<FiledReport>(
          `SELECT id, filed_at AS filedAt, reason, details, contact, invite
           FROM reports ORDER BY filed_at`,
        )
        .toArray(),
    };
  }

  override async alarm(): Promise<void> {
    this.#sql.exec("DELETE FROM reports WHERE filed_at <= ?", Date.now() - REPORT_RETENTION_MS);
    await this.#schedulePurge();
  }

  async #schedulePurge(): Promise<void> {
    const { oldest } = this.#sql
      .exec<{ oldest: number | null }>("SELECT MIN(filed_at) AS oldest FROM reports")
      .one();
    if (oldest !== null) await this.ctx.storage.setAlarm(oldest + REPORT_RETENTION_MS);
  }
}
