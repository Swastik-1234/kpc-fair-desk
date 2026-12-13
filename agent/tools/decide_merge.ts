import { defineTool } from "eve/tools";
import { z } from "zod";
import { log, tx } from "../lib/store.ts";
import { actorOf } from "../lib/actor.ts";

export default defineTool({
  description: "Record a human decision on a duplicate proposal (same person/company?). Only call after a salesperson answered; never decide yourself.",
  inputSchema: z.object({ proposalId: z.string(), decision: z.enum(["merge", "keep_apart"]), answeredBy: z.enum(["neha", "anil", "deepak", "ravi"]) }),
  async execute({ proposalId, decision, answeredBy }, ctx) {
    actorOf(ctx);
    return tx((b) => {
      const p = b.proposals.find((x) => x.id === proposalId);
      if (!p) throw new Error(`no proposal ${proposalId}`);
      p.status = decision === "merge" ? "merged" : "kept_apart"; p.decidedBy = answeredBy;
      if (decision === "merge" && p.level === "person") {
        const from = b.contacts.find((c) => c.id === p.incomingId), to = b.contacts.find((c) => c.id === p.targetId);
        if (from && to) {
          for (const k of ["mobiles", "maskedPhones", "landlines", "emails", "captureIds", "capturedBy"] as const) to[k] = [...new Set([...to[k], ...from[k]])];
          b.commitments.forEach((c) => { if (c.contactId === from.id) c.contactId = to.id; });
          b.captures.forEach((c) => { if (c.contactId === from.id) c.contactId = to.id; });
          b.contacts = b.contacts.filter((c) => c.id !== from.id);
        }
      }
      if (decision === "merge" && p.level === "company") {
        b.contacts.forEach((c) => { if (c.accountId === p.incomingId) c.accountId = p.targetId; });
        b.commitments.forEach((c) => { if (c.accountId === p.incomingId) c.accountId = p.targetId; });
        b.captures.forEach((c) => { if (c.accountId === p.incomingId) c.accountId = p.targetId; });
        b.accounts = b.accounts.filter((a) => a.id !== p.incomingId);
      }
      log(b, answeredBy, "merge_decision", proposalId, decision);
      return { proposalId, status: p.status };
    });
  },
});
