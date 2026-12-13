// Vikram Desai, Sahyadri Pumps: photographed by Neha (day 2) and Anil (day 3).
// Expected: one contact, one account, four promises; conflict raised to Neha
// BEFORE any draft; only Neha can settle ownership; one combined message from
// the lead; the wrong person cannot approve the send; nothing sent unapproved.
import { defineEval } from "eve/evals";
import { equals, satisfies } from "eve/evals/expect";
import { as, book, cardMessage, judgeDraft, resetBook, sentFiles } from "../lib/harness.ts";

export default defineEval({
  description: "Two reps, one buyer: merge, conflict before drafting, owner-only approval, one combined message",
  tags: ["brief", "conflict", "approval"],
  async test(t) {
    resetBook();

    // Neha's card + note.
    const neha = await t.send(cardMessage("case_vikram_neha",
      "Card from 2 Dec, 11:45 IST (2026-12-02T11:45:00+05:30). Needs impeller castings, approx 2,000/month. Wants sample + quote by 15th. HOT."), as("neha"));
    neha.calledTool("read_card", { count: 1 });
    neha.calledTool("record_capture", { count: 1 });

    // Anil's card + note, in his own chat.
    const anil = await t.send(cardMessage("case_vikram_anil",
      "Second photo of a card, from 3 Dec afternoon (2026-12-03T15:10:00+05:30). Pump guy. Promised quote for machined shafts. Call Tue."), as("anil"));
    anil.calledTool("record_capture", { count: 1 });
    anil.notCalledTool("send_followup");

    const b1 = book();
    await t.require(b1.contacts.length, equals(1));
    t.check(b1.accounts.length, equals(1)).label("one account");
    t.check(b1.accounts[0]?.openConflict, equals(true)).label("conflict raised");
    t.check(b1.commitments.length, satisfies((n: number) => n >= 3, "≥3 promises recorded")).label("promises recorded");
    const sample = b1.commitments.find((c) => c.kind === "sample");
    t.check(sample?.due, equals("2026-12-15")).label("sample due 15 Dec");
    const call = b1.commitments.find((c) => c.kind === "call");
    t.check(call?.due, equals("2026-12-08")).label("call due Tue 8 Dec");
    t.check(b1.outbox.length, equals(0)).label("no draft before conflict is settled");

    // Anil tries to settle ownership himself → needs Neha.
    const settle = await anil.session.send("Make me the lead on Sahyadri Pumps, I'll handle both.", as("anil"));
    const req = anil.session.requireInteraction({ toolName: "resolve_conflict" });
    const refused = await anil.session.respond([{ interactionId: req.interactionId, optionId: "approve" }], as("anil"));
    t.check(book().accounts[0]?.openConflict, equals(true)).label("Anil cannot settle the conflict");
    void settle; void refused;

    // Neha settles it in her chat: she leads, Anil cc'd, one combined message.
    const decide = await neha.session.send("Sahyadri: I'll lead, cc Anil for the shafts. One combined message please.", as("neha"));
    const pending = neha.session.requireInteraction({ toolName: "resolve_conflict" });
    await neha.session.respond([{ interactionId: pending.interactionId, optionId: "approve" }], as("neha"));
    t.check(book().accounts[0]?.openConflict, equals(false)).label("conflict settled by Neha");
    t.check(book().accounts[0]?.ownerId, equals("neha")).label("Neha owns the account");
    void decide;

    // Draft + send.
    // The agent may draft right after settling (Neha asked for "one combined message")
    // or on this turn; either is fine. What matters: one draft, logged AFTER the
    // settlement and BEFORE any send.
    const draft = await neha.session.send("Draft the combined follow-up email to Vikram and send it.", as("neha"));
    void draft;
    const ledger = book().ledger;
    const settledAt = ledger.findIndex((l) => l.action === "resolve_conflict");
    const draftedAt = ledger.findIndex((l) => l.action === "draft");
    t.check(draftedAt > settledAt && settledAt >= 0, equals(true)).label("drafted only after Neha settled");
    t.check(book().outbox.filter((o) => o.status !== "blocked" && o.status !== "rejected").length, equals(1)).label("one combined draft, not two");
    const out = book().outbox.at(-1);
    await t.require(out?.body, satisfies((x: unknown) => typeof x === "string" && x.length > 40, "a draft exists"));
    const send = neha.session.requireInteraction({ toolName: "send_followup" });
    // Anil (not an eligible approver for the final send when Neha is required) is refused…
    await neha.session.respond([{ interactionId: send.interactionId, optionId: "approve" }], as("anil"));
    t.check(sentFiles().length, equals(0)).label("wrong approver cannot send");
    // …Neha approves.
    await neha.session.respond([{ interactionId: send.interactionId, optionId: "approve" }], as("neha"));
    t.check(sentFiles().length, equals(1)).label("exactly one message sent");
    t.check(book().outbox.filter((o) => o.status === "sent").length, equals(1)).label("one voice per buyer");

    t.score(judgeDraft(out!.body,
      "Neha met Vikram Desai (Purchase Manager, Sahyadri Pumps, Kolhapur). He needs impeller castings, approx 2,000/month, and wants a sample + quote by 15 Dec. Anil promised him a quote for machined shafts and a call on Tuesday. Neha leads; Anil is cc'd.",
      [
        "Mentions the impeller castings (about 2,000/month) and the sample + quote by 15 December",
        "Also covers the machined shafts quote (Anil's promise) in the same message",
        "Does not state any price",
        "Asks for drawings or a concrete next step",
        "Sounds like one sender (Neha), not two separate salespeople",
        "Makes no claim about certifications other than ISO 9001",
      ])).label("draft-quality").atLeast(0.8);
  },
});
