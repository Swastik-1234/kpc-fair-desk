import { defineTool } from "eve/tools";
import { z } from "zod";
import { bool } from "../lib/zod_lenient.ts";
import { log, tx } from "../lib/store.ts";
import { normalizePhone } from "../lib/phone.ts";
import { actorOf } from "../lib/actor.ts";

/** A confirmed number must agree with every digit we could see on the card. */
function consistentWithMask(e164: string, masked: string): boolean {
  const full = e164.replace(/\D/g, "").slice(-10);
  const m = masked.replace(/[^0-9X]/gi, "").slice(-10);
  if (m.length !== 10) return true;
  return [...m].every((ch, i) => /x/i.test(ch) || ch === full[i]);
}

/**
 * The number must be one the REP actually typed or said in this chat, digit for digit.
 * A model can "repair" a wrong number so it fits the visible digits; this makes that impossible.
 */
export function saidByRep(e164: string, messages: readonly { role: string; content: unknown }[]): boolean {
  const ten = e164.replace(/\D/g, "").slice(-10);
  // What the rep wrote: their own messages, plus their answers to ask_question (a typed answer to
  // an open question arrives as that tool's result, not as a user message).
  const said: string[] = [];
  for (const m of messages) {
    if (m.role === "user") {
      if (typeof m.content === "string") said.push(m.content);
      else if (Array.isArray(m.content)) for (const p of m.content) if (p && typeof p === "object" && (p as { type?: string }).type === "text") said.push(String((p as { text?: unknown }).text ?? ""));
    }
    if (m.role === "tool" && Array.isArray(m.content)) {
      for (const p of m.content as { type?: string; toolName?: string; output?: unknown }[]) if (p?.type === "tool-result" && p.toolName === "ask_question") said.push(JSON.stringify(p.output ?? ""));
    }
  }
  const runs = said.flatMap((t) => t.match(/\+?\d[\d\s().-]{8,}\d/g) ?? []);
  return runs.some((r) => r.replace(/\D/g, "").slice(-10) === ten);
}

export default defineTool({
  description: "Update a contact from what a rep told you: confirm a full phone number exactly as the rep typed it (it must appear in their message and agree with every visible digit on the card; if it contradicts, tell the rep, never adjust digits), mark WhatsApp OK, or mark do-not-contact (suppresses every rep and channel).",
  inputSchema: z.object({
    contactId: z.string(),
    confirmedPhone: z.string().optional(),
    whatsappOk: bool().optional(),
    doNotContact: bool().optional(),
    reason: z.string(),
  }),
  async execute(input, ctx) {
    const rep = actorOf(ctx);
    return tx((b) => {
      const c = b.contacts.find((x) => x.id === input.contactId);
      if (!c) throw new Error(`no contact ${input.contactId}`);
      const out: Record<string, unknown> = { contactId: c.id };
      if (input.confirmedPhone) {
        const p = normalizePhone(input.confirmedPhone);
        if (!p.e164) return { ...out, error: `"${input.confirmedPhone}" is not a complete valid number (${p.issues.join(", ")})` };
        if (!saidByRep(p.e164, ctx.messages as readonly { role: string; content: unknown }[])) return { ...out, error: `${p.display} is not a number the rep gave in this chat. Pass the number exactly as the rep typed it; never adjust digits.` };
        const clash = c.maskedPhones.find((m) => !consistentWithMask(p.e164!, m));
        if (clash) return { ...out, error: `${p.display} contradicts the digits visible on the card (${clash}); ask the rep to re-check` };
        if (p.kind === "mobile" && !c.mobiles.includes(p.e164)) c.mobiles.push(p.e164);
        if (p.kind === "landline" && !c.landlines.includes(p.e164)) c.landlines.push(p.e164);
        c.maskedPhones = c.maskedPhones.filter((m) => !consistentWithMask(p.e164!, m));
        (c.fieldSources ??= {})[p.e164] = { source: "rep", verified: true, at: new Date().toISOString(), by: rep };
        out.phone = p.display;
      }
      if (input.whatsappOk !== undefined) c.whatsappOptIn = input.whatsappOk;
      if (input.doNotContact !== undefined) c.doNotContact = input.doNotContact;
      log(b, rep, "update_contact", c.id, input.reason);
      return { ...out, whatsappOptIn: c.whatsappOptIn, doNotContact: c.doNotContact };
    });
  },
});
