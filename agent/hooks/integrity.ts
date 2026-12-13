import { defineHook } from "eve/hooks";
import { call } from "eve/events";

// After every tool call that changes the lead book, re-check the invariants
// with code that is independent of the code that wrote the data:
//   • no completed phone number where the card had hidden digits (unless a rep confirmed it)
//   • no contact that merges two different people; every merge has a hard key or a human decision
//   • no message sent without every required approval
// Results go to the audit ledger and the live stream (dashboard). A violation
// cancels the turn: better to stop than to act on corrupted data.
const WATCHED = new Set(["read_card", "record_capture", "update_contact", "decide_merge", "send_followup"]);

export default defineHook({
  events: {
    async "call.settled"(event, ctx) {
      const c = call(ctx.view, event.data.callId);
      if (!c || !WATCHED.has(c.name) || c.state !== "completed") return;
      const { load, tx, log } = await import("../lib/store.ts");
      const { allInvariants } = await import("../lib/integrity.ts");
      const result = allInvariants(load());
      const violations = [...result.phone, ...result.merge, ...result.send];
      tx((b) => log(b, "integrity-hook", violations.length ? "integrity_violation" : "integrity_ok", c.name, violations.join(" | ") || `checked after ${c.name}: phones, merges, sends OK`));
      ctx.emitData("expo.integrity", { after: c.name, ok: violations.length === 0, violations });
      if (violations.length) ctx.cancel(`Integrity check failed after ${c.name}: ${violations[0]}`);
    },
  },
});
