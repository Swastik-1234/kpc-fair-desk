import { defineTool } from "eve/tools";
import { z } from "zod";
import { load } from "../lib/store.ts";
import { accountCard, digest, findAccounts } from "../lib/views.ts";
import { topLeads } from "../lib/report.ts";
import { actorOf } from "../lib/actor.ts";

export default defineTool({
  description: "Look things up in the team's lead book: the ranked TOP leads (who matters most, owner, what was promised, status), find accounts, open one account card (contacts, promises, drafts, open duplicate proposals), a digest of what is due/overdue/going cold/in conflict/awaiting approval, suppliers, or competitor intel.",
  inputSchema: z.object({
    view: z.enum(["top", "find", "account", "digest", "suppliers", "intel"]),
    limit: z.preprocess((v) => (v == null || v === "" ? undefined : Number(v)), z.number().int().min(1).max(100).optional()).describe("For top: how many (default 20)"),
    query: z.string().optional().describe("For find: name, company, email, phone or city"),
    accountId: z.string().optional(),
    forRep: z.enum(["neha", "anil", "deepak", "ravi", "team"]).optional().describe("For digest; defaults to the caller"),
  }),
  async execute({ view, query, accountId, forRep, limit }, ctx) {
    const b = load();
    if (view === "top") return { top: topLeads(b, limit ?? 20) };
    if (view === "find") return { matches: findAccounts(b, query ?? "") };
    if (view === "account") return accountCard(b, accountId ?? "");
    if (view === "suppliers") return { suppliers: b.suppliers };
    if (view === "intel") return { intel: b.intel };
    const rep = forRep === "team" ? null : forRep ?? actorOf(ctx);
    return digest(b, rep, new Date().toISOString());
  },
});
