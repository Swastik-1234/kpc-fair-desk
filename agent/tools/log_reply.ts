import { defineTool } from "eve/tools";
import { z } from "zod";
import { tx } from "../lib/store.ts";
import { actorOf } from "../lib/actor.ts";
import { recordOptOut, recordReply, leadStage, STAGE_LABEL } from "../lib/lifecycle.ts";
import { bool, strOrNull } from "../lib/zod_lenient.ts";

// The buyer answered (on WhatsApp, email or phone): log it so the lead moves to Connected,
// nudges stop, and snoozed promises come back. An objection ("don't message me", "remove me")
// suppresses that person for every rep and channel, but only when the quoted words are really
// in what the buyer said (code checks the quote against the reply text).
export default defineTool({
  description:
    "Log a buyer's reply that a rep reports (WhatsApp, email, call). Moves the lead to Connected, stops reminders to chase, lifts snoozes. " +
    "If the buyer asked not to be contacted, set optOut=true and quote their exact words in optOutWords. Find the account with lead_book view=find first.",
  inputSchema: z.object({
    accountId: z.string(),
    contactId: strOrNull().describe("Who replied, if known"),
    channel: z.enum(["whatsapp", "email", "call", "in_person"]).default("whatsapp"),
    replyText: z.string().describe("What the buyer said, as the rep reported it (verbatim, any language)"),
    summary: z.string().describe("One line in English: what they said and what they want next"),
    optOut: bool().default(false),
    optOutWords: strOrNull().describe("The buyer's exact words asking not to be contacted; must appear in replyText"),
  }),
  async execute(input, ctx) {
    const rep = actorOf(ctx);
    return tx((b) => {
      const a = b.accounts.find((x) => x.id === input.accountId);
      if (!a) throw new Error(`No account ${input.accountId}. Look it up with lead_book view=find.`);
      const { lifted } = recordReply(b, a.id, rep, `${input.channel}: ${input.summary}`);
      let optedOut: { contactId: string; withdrawn: string[] } | null = null;
      if (input.optOut) {
        const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
        if (!input.optOutWords || !norm(input.replyText).includes(norm(input.optOutWords))) {
          return { logged: true, optOut: "not recorded: quote the buyer's own words asking not to be contacted (they must be in replyText)", stage: STAGE_LABEL[leadStage(b, a.id).stage] };
        }
        const contactId = input.contactId ?? b.contacts.find((c) => c.accountId === a.id)?.id;
        if (!contactId) return { logged: true, optOut: "no contact on this account to suppress" };
        optedOut = { contactId, ...recordOptOut(b, contactId, rep, `${input.channel}: "${input.optOutWords}"`) };
      }
      const st = leadStage(b, a.id);
      return { logged: true, account: a.name, stage: STAGE_LABEL[st.stage], because: st.because, snoozesLifted: lifted, optedOut,
        next: optedOut ? "tell the rep nobody will message this person again; do not draft" : "ask what the buyer wants next; if it is a promise (quote, sample, call), record it with log_note" };
    });
  },
});
