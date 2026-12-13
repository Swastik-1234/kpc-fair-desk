import { defineTool } from "eve/tools";
import { z } from "zod";
import { log, tx } from "../lib/store.ts";
import { resolveDate } from "../lib/dates.ts";
import { actorOf } from "../lib/actor.ts";
import { snoozePromise, waivePromise } from "../lib/lifecycle.ts";

// A promise ends in one of three ways, each with its reason on record:
// kept (done) needs evidence, waived needs the buyer's or manager's reason, cancelled = recorded by mistake.
// Snoozing hides it until a date or until the buyer replies, whichever comes first.
export default defineTool({
  description:
    "Close, waive, snooze or re-date a promise. done = kept, needs evidence ('quote emailed out_004', 'sample dispatched, LR 5521'). " +
    "waived = no longer needed, needs the reason ('buyer said no sample needed'). cancelled = recorded by mistake. " +
    "snoozeDatePhrase hides it until that date or the buyer's next reply.",
  inputSchema: z.object({
    commitmentId: z.string(),
    status: z.enum(["open", "done", "waived", "cancelled"]),
    evidence: z.string().optional().describe("For done: what was done. For waived: why it is no longer needed."),
    newDatePhrase: z.string().optional().describe("e.g. '18th' or 'next Monday', exactly as the rep said it"),
    snoozeDatePhrase: z.string().optional().describe("e.g. 'Monday', exactly as said"),
  }),
  async execute(input, ctx) {
    const rep = actorOf(ctx);
    const now = new Date().toISOString();
    return tx((b) => {
      const c = b.commitments.find((x) => x.id === input.commitmentId);
      if (!c) throw new Error(`no commitment ${input.commitmentId}`);
      if (input.status === "done" && !input.evidence) return { error: "closing a promise needs evidence of what was done" };
      if (input.status === "waived") {
        if (!input.evidence) return { error: "waiving a promise needs the reason it is no longer needed" };
        return waivePromise(b, c.id, rep, input.evidence);
      }
      if (input.snoozeDatePhrase) {
        const r = resolveDate(input.snoozeDatePhrase, now);
        const until = r.date ?? r.window?.from ?? null;
        if (!until) return { error: `could not read a date from "${input.snoozeDatePhrase}"` };
        if (r.ambiguous) return { error: `"${input.snoozeDatePhrase}" is ambiguous (${r.rule}); ask which date` };
        return snoozePromise(b, c.id, rep, until);
      }
      if (input.newDatePhrase) {
        const r = resolveDate(input.newDatePhrase, now);
        if (r.ambiguous) return { error: `"${input.newDatePhrase}" is ambiguous (${r.rule}); ask which date before re-dating` };
        c.due = r.date; c.dueWindow = r.window; c.dueRule = r.rule;
      }
      c.status = input.status; c.evidence = input.evidence ?? c.evidence;
      log(b, rep, "update_commitment", c.id, `${input.status}${input.evidence ? `: ${input.evidence}` : ""}${input.newDatePhrase ? ` · re-dated to ${c.due ?? c.dueWindow?.to}` : ""}`);
      return c;
    });
  },
});
