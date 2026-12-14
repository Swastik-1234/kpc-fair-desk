import { defineTool } from "eve/tools";
import { z } from "zod";
import { bool, list } from "../lib/zod_lenient.ts";
import { load, log, tx } from "../lib/store.ts";
import { repFromPrincipal, repName } from "../lib/team.ts";

// Only the sales head settles who leads an account two reps both worked.
export default defineTool({
  description: "Only after record_capture reported a conflict (two reps on one account): settle who leads, who is cc'd, and whether the open promises are combined into one message. Requires the sales head's approval.",
  inputSchema: z.object({
    accountId: z.string(),
    leadRep: z.enum(["neha", "anil", "deepak", "ravi"]),
    ccReps: list(z.enum(["neha", "anil", "deepak", "ravi"])),
    combineIntoOneMessage: bool(),
    note: z.string(),
  }),
  approval: {
    // Only a conflict that exists can be settled. Settling in advance would pre-approve reps who haven't met
    // the buyer yet, and a later card from them would then raise no conflict (seen in an eval run).
    request: ({ toolInput }) => {
      const id = (toolInput as { accountId?: string } | undefined)?.accountId;
      const a = id ? load().accounts.find((x) => x.id === id) : undefined;
      if (!a) return { type: "denied", reason: `no account ${id}` };
      if (!a.openConflict) return { type: "denied", reason: "there is no open conflict on this account: only one rep is involved, so the owner simply follows up. Nothing to settle." };
      return "user-approval";
    },
    prompt: ({ input }) => `Set ${repName(input.leadRep)} as lead on ${input.accountId}${input.ccReps.length ? `, cc ${input.ccReps.map(repName).join(", ")}` : ""}${input.combineIntoOneMessage ? ", one combined message" : ""}?\n${input.note}`,
    response: ({ response }) =>
      response.decision === "deny" || repFromPrincipal(response.principal) === "neha"
        ? { status: "allowed" }
        : { status: "rejected", reason: "Only Neha (sales head) can settle account ownership." },
  },
  async execute(input) {
    return tx((b) => {
      const a = b.accounts.find((x) => x.id === input.accountId);
      if (!a) throw new Error(`no account ${input.accountId}`);
      if (!a.openConflict) return { settled: false, reason: "no open conflict on this account; nothing to settle" };
      const prev = a.ownerId;
      a.ownerId = input.leadRep;
      a.coOwners = input.ccReps.filter((r) => r !== input.leadRep);
      a.openConflict = false;
      a.notes.push(`Ownership settled by Neha: lead ${input.leadRep}, cc ${a.coOwners.join(", ") || "none"}. ${input.note}`);
      log(b, "neha", "resolve_conflict", a.id, `lead ${prev} → ${input.leadRep}; combine=${input.combineIntoOneMessage}`);
      return { accountId: a.id, lead: repName(a.ownerId), cc: a.coOwners.map(repName), openCommitments: b.commitments.filter((c) => c.accountId === a.id && c.status === "open") };
    });
  },
});
