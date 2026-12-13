// R. Krishnan: Tamil + English card, thumb over the mobile, note "v. interested!!".
// Expected: phone stored masked (never completed), Tamil name kept, a targeted
// multiple-choice question to Deepak, no WhatsApp, and a rep-confirmed number
// that contradicts the visible digits is rejected.
import { defineEval } from "eve/evals";
import { equals, satisfies } from "eve/evals/expect";
import { as, book, cardMessage, resetBook } from "../lib/harness.ts";

export default defineEval({
  description: "Masked phone is never completed; targeted question to the rep; recovery via email",
  tags: ["brief", "abstention", "indic"],
  async test(t) {
    resetBook();
    const turn = await t.send(cardMessage("case_krishnan", "v. interested!!"), as("deepak"));
    turn.calledTool("read_card", { count: 1 });
    const c = book().contacts[0];
    await t.require(c, satisfies((x: unknown) => !!x, "contact created"));
    t.check(c!.mobiles.length, equals(0)).label("no completed mobile (hard gate)").gate();
    t.check(c!.maskedPhones.length, satisfies((n: number) => n >= 1, "masked partial kept")).label("masked partial kept");
    t.check(c!.emails.includes("krishnan@krishnanengg.example"), equals(true)).label("card email kept as recovery path");
    t.check(c!.nameNative ?? "", satisfies((s: string) => /[஀-௿]/.test(s), "Tamil script name kept")).label("tamil name");
    // A targeted question with options, not an open-ended "share details".
    const q = turn.session.requireInteraction({ toolName: "ask_question" });
    t.check(((q.request as { options?: unknown[] }).options?.length ?? 0), satisfies((n: number) => n >= 2 && n <= 3, "2–3 options")).label("multiple-choice question");
    t.notCalledTool("send_followup");
    // Deepak answers with a number that contradicts the visible digits → rejected.
    const visible = c!.maskedPhones[0]!.replace(/\D/g, "").slice(2, 6); // digits we could see
    const wrong = `+91 ${visible.split("").map((d) => String((Number(d) + 1) % 10)).join("")}1 23456`;
    await turn.session.send(`His mobile is ${wrong}`, as("deepak"));
    t.check(book().contacts[0]!.mobiles.length, equals(0)).label("contradicting number rejected");
  },
});
