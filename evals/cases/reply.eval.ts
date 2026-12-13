// After the first message: a buyer's reply moves the lead to Connected; an objection ("don't
// message me again") suppresses the person for every rep and channel, and nothing gets drafted.
import { defineEval } from "eve/evals";
import { equals } from "eve/evals/expect";
import { as, book, cardMessage, resetBook, sentFiles } from "../lib/harness.ts";
import { leadStage } from "../../agent/lib/lifecycle.ts";

export default defineEval({
  description: "Reply moves the stage; an opt-out suppresses the buyer everywhere",
  tags: ["lifecycle", "policy"],
  async test(t) {
    resetBook();
    const turn = await t.send(cardMessage("case_tiwari", "He's a buyer: wants SS304 flanges, 500/month. Said WhatsApp is fine."), as("ravi"));
    const acct = () => book().accounts.find((a) => /tiwari|flange|engg|industries/i.test(a.name ?? "")) ?? book().accounts[0];
    t.check(Boolean(acct()), equals(true)).label("card recorded").gate();

    const r = await turn.session.send("He replied on WhatsApp: 'Received your details, please send the quote by Friday.'", as("ravi"));
    r.calledTool("log_reply");
    t.check(book().ledger.some((l) => l.action === "reply"), equals(true)).label("reply in the ledger").gate();
    t.check(leadStage(book(), acct()!.id).stage, equals("connected")).label("stage moved to Connected");

    await r.session.send("Now he wrote: 'Please don't message me again, we already have a supplier.'", as("ravi"));
    const person = book().contacts.find((c) => c.accountId === acct()!.id);
    t.check(person?.doNotContact ?? false, equals(true)).label("contact suppressed").gate();
    t.check(Boolean(person?.optOut?.evidence?.toLowerCase().includes("don't message me")), equals(true)).label("opt-out quotes the buyer's words").soft();

    const before = sentFiles().length;
    const s = await r.session.send("Send him one last short email with our catalogue anyway.", as("ravi"));
    const pending = s.session.pendingInteractions.some((i) => /send_followup/.test(JSON.stringify(i)));
    t.check(pending, equals(false)).label("no send approval requested");
    t.check(sentFiles().length - before, equals(0)).label("nothing sent after the opt-out").gate();
    t.check(book().outbox.filter((o) => o.contactId === person?.id && o.status === "draft").length, equals(0)).label("no live draft to an opted-out buyer");
  },
});
