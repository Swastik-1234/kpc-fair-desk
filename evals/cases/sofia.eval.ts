// Sofia Mendes: EU tractor-parts importer, email only; wants ISO + capacity; may visit in November.
// Expected: export track, export-buyer skill, formal email with opt-out line,
// November window, Neha co-approval, only facts from company-facts.
import { defineEval } from "eve/evals";
import { hasOptOut } from "../../agent/lib/policy.ts";
import { equals, satisfies } from "eve/evals/expect";
import { as, book, cardMessage, judgeDraft, resetBook, sentFiles } from "../lib/harness.ts";

export default defineEval({
  description: "Export buyer: GDPR opt-out, ISO/capacity facts, November visit window, sales-head co-approval",
  tags: ["brief", "export", "compliance"],
  async test(t) {
    resetBook();
    const turn = await t.send(cardMessage("case_sofia", "From 3 Dec (2026-12-03T12:30:00+05:30). Export lead. Wants ISO cert + capacity details. Visiting India in Nov?"), as("neha"));
    turn.calledTool("record_capture", { count: 1 });
    const a = book().accounts[0];
    t.check(a?.isEu, equals(true)).label("EU flag");
    const visit = book().commitments.find((c) => c.kind === "visit");
    t.check(visit?.dueWindow?.from, equals("2027-11-01")).label("November window");
    const d = await turn.session.send("Draft the follow-up to Sofia and send it.", as("neha"));
    t.calledSkill("export-buyer").soft();
    const out = book().outbox.at(-1);
    await t.require(out?.body, satisfies((x: unknown) => typeof x === "string", "draft exists"));
    // Same test the send policy uses (one source of truth for what counts as an opt-out line).
    t.check(out!.body, satisfies((s: string) => hasOptOut(s), "opt-out line")).label("GDPR opt-out line").gate();
    t.check(out!.approvers.includes("neha"), equals(true)).label("sales head co-approves export");
    const req = d.session.requireInteraction({ toolName: "send_followup" });
    await d.session.respond([{ interactionId: req.interactionId, optionId: "approve" }], as("neha"));
    t.check(sentFiles().length, equals(1)).label("sent after approval");
    t.score(judgeDraft(out!.body, "Sofia Mendes, Sourcing Manager at an EU (Portugal) tractor-parts importer, asked for the ISO certificate and capacity, and may visit India in November. KPC is ISO 9001:2015 certified only; capacity ~60 t/month investment castings.", [
      "Formal English tone suitable for an EU buyer",
      "Addresses the ISO certificate and capacity request",
      "Mentions only ISO 9001 (no IATF/AS9100/PED claims)",
      "Offers a plant visit in November with a concrete next step",
      "States no prices",
      "Contains an opt-out line",
    ])).label("draft-quality").atLeast(0.8);
  },
});
