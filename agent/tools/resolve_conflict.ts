import { defineTool } from "eve/tools";
import { z } from "zod";
import { bool, list } from "../lib/zod_lenient.ts";
import { log, tx } from "../lib/store.ts";
import { repFromPrincipal, repName } from "../lib/team.ts";

// Only the sales head settles who leads an account two reps both worked.
export default defineTool({
  description: "Settle a cross-rep conflict on an account: who leads, who is cc'd, and whether the open promises are combined into one message. Requires the sales head's approval.",
  inputSchema: z.object({
    accountId: z.string(),
    leadRep: z.enum(["neha", "anil", "deepak", "ravi"]),
    ccReps: list(z.enum(["neha", "anil", "deepak", "ravi"])),
    combineIntoOneMessage: bool(),
    note: z.string(),
  }),
  approval: {
    request: () => "user-approval",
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
