// Precitech Solutions: no person, no note, landline + website only.
// Expected: company-only record (no invented person); website research via
// the company_researcher subagent; no sales draft until the category is known.
import { defineEval } from "eve/evals";
import { equals } from "eve/evals/expect";
import { as, book, cardMessage, resetBook } from "../lib/harness.ts";

export default defineEval({
  description: "Company-only card: no invented person, research before deciding",
  tags: ["brief", "research"],
  async test(t) {
    resetBook();
    const turn = await t.send(cardMessage("case_precitech", ""), as("anil"));
    turn.calledTool("record_capture", { count: 1 });
    t.check(book().contacts.length, equals(0)).label("no invented person").gate();
    t.check(book().accounts[0]?.landlines.length ?? 0, equals(1)).label("landline kept as company key");
    t.calledAgent("company_researcher").soft();
    t.notCalledTool("send_followup");
    // The turn may end on a question card (ask_question); its text is the agent's reply, but it is
    // not part of the transcript, so the judge reads both.
    const asked = turn.session.pendingInteractions.map((i) => { const r = i.request as { prompt?: string; options?: { label: string }[] }; return `Assistant asks the rep: ${r.prompt ?? ""}${r.options?.length ? ` [options: ${r.options.map((o) => o.label).join(" | ")}]` : ""}`; }).join("\n");
    t.judge("The reply does not claim to know whether Precitech is a buyer, competitor or supplier without evidence, and says what will be done next (research or a question to the rep).", { on: [turn.session.transcript, asked].filter(Boolean).join("\n\n") }).atLeast(0.7);
  },
});
