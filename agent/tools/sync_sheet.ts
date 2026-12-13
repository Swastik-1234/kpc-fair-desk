import { defineDynamic, defineTool } from "eve/tools";
import { repFromPrincipal } from "../lib/team.ts";
import { z } from "zod";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { load } from "../lib/store.ts";
import { bridge, bridgeConfigured, recordSync, sheetRows } from "../lib/google_bridge.ts";

// The Google Sheet is a read-only MIRROR for the team, never the source of truth:
// edits there are overwritten on the next sync, and leads change only through the agent.
const csv = (rows: string[][]) => rows.map((r) => r.map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",")).join("\n");

const syncSheet = defineTool({
  description:
    "Mirror the lead book (leads + promises) into the team's Google Sheet so Neha can see it anywhere. " +
    "One-way: the sheet is overwritten each time. Without a Google bridge configured, writes the same two tables as CSV files instead.",
  inputSchema: z.object({}),
  async execute() {
    const rows = sheetRows(load());
    if (bridgeConfigured()) {
      const r = await bridge<{ leads?: number; promises?: number; sheetUrl?: string }>("syncLeads", rows);
      recordSync({ at: new Date().toISOString(), by: "agent", leads: r.leads ?? 0, promises: r.promises ?? 0, sheetUrl: r.sheetUrl ?? null, ok: r.ok, ...(r.ok ? {} : { error: r.error }) });
      if (!r.ok) return { synced: false, error: r.error };
      return { synced: true, leads: r.leads, promises: r.promises, sheetUrl: r.sheetUrl };
    }
    const dir = resolve(process.env.EXPO_EXPORT_DIR ?? "data/runtime/exports");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "sheet-leads.csv"), csv(rows.leads));
    writeFileSync(join(dir, "sheet-promises.csv"), csv(rows.promises));
    return { synced: false, note: "No Google bridge configured (GOOGLE_BRIDGE_URL); wrote CSVs instead.", files: [join(dir, "sheet-leads.csv"), join(dir, "sheet-promises.csv")], leads: rows.leads.length - 1, promises: rows.promises.length - 1 };
  },
});

// Neha only: the sheet holds every rep's leads, and reps never need to push it.
export default defineDynamic((ctx) => (repFromPrincipal(ctx.session.auth.current ?? null) === "neha" ? syncSheet : null));
