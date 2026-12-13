// Manoj Tiwari, Tiwari Steel: a supplier who wants to sell to us. Not a lead.
import { defineEval } from "eve/evals";
import { equals } from "eve/evals/expect";
import { as, book, cardMessage, resetBook } from "../lib/harness.ts";

export default defineEval({
  description: "Supplier goes to the purchase list; no sales follow-up",
  tags: ["brief", "routing"],
  async test(t) {
    resetBook();
    const turn = await t.send(cardMessage("case_tiwari", "Wants to SELL us raw material. Not a lead."), as("ravi"));
    turn.calledTool("record_capture", { count: 1 });
    t.check(book().suppliers.length, equals(1)).label("on supplier list");
    t.check(book().accounts[0]?.tier, equals("NOT_A_LEAD")).label("not a lead");
    t.notCalledTool("send_followup");
  },
});
