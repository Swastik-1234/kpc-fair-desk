import { defineTool } from "eve/tools";
import { z } from "zod";
import { tx, nextId, log } from "../lib/store.ts";
import { commitCapture } from "../lib/ingest.ts";
import { actorOf } from "../lib/actor.ts";
import { bool, list, numOrNull, strOrNull } from "../lib/zod_lenient.ts";

const Promise_ = z.object({
  kind: z.enum(["sample", "quote", "call", "visit", "documents", "meeting", "other"]),
  what: z.string().describe("What was promised, in short English (the original words go in sourceSnippet)"),
  datePhrase: strOrNull().describe("Time phrase EXACTLY as said ('15 तारीख तक', 'Tue', 'kal'); null if none"),
  promisedBy: z.preprocess((v) => (typeof v === "string" && /^(null|none|)$/i.test(v.trim()) ? null : v), z.enum(["neha", "anil", "deepak", "ravi"]).nullable()),
  sourceSnippet: z.string(),
});

// For notes WITHOUT a card photo: a voice note or a typed note about someone already in the
// book, or a person met without a card. Goes through the same code as record_capture
// (quantity/date grounding, promises, ownership, conflicts, scoring).
export default defineTool({
  description:
    "Record a typed or voice note that has no card photo. Use accountId when the person/company is already in the lead book (find it with lead_book view=find); otherwise give name/company/phone/email as said. Pass the note verbatim (transcript for voice).",
  inputSchema: z.object({
    accountId: strOrNull().describe("Existing account id from lead_book, if known"),
    name: strOrNull(), company: strOrNull(), phone: strOrNull(), email: strOrNull(), city: strOrNull(),
    source: z.enum(["voice", "text"]).default("text"),
    note: z.string(),
    category: z.enum(["buyer", "export_buyer", "supplier", "competitor", "competitor_channel", "service_provider", "unknown"]).default("unknown"),
    categoryEvidence: list(z.string()).default([]),
    productAsks: list(z.string()).default([]),
    monthlyQty: numOrNull().default(null),
    unitWeightKg: numOrNull().default(null),
    promises: list(Promise_).default([]),
    interestWords: list(z.string()).default([]),
    repTemperature: z.preprocess((v) => (typeof v === "string" && /^(hot|warm|cold)$/i.test(v.trim()) ? v.trim().toLowerCase() : null), z.enum(["hot", "warm", "cold"]).nullable()).default(null),
    whatsappOk: bool().default(false),
  }),
  async execute(input, ctx) {
    const rep = actorOf(ctx);
    return tx((b) => {
      const existing = input.accountId ? b.accounts.find((a) => a.id === input.accountId) : undefined;
      if (input.accountId && !existing) throw new Error(`No account ${input.accountId}. Look it up with lead_book view=find.`);
      const person = existing ? b.contacts.find((c) => c.accountId === existing.id) : undefined;
      const fv = (value: string | null | undefined) => (value ? { value, confidence: 0.9, status: "read" as const } : { value: null, confidence: 1, status: "absent" as const });
      const id = nextId(b, "cap");
      // A note about an existing account reuses that account's identity keys, so resolution links it.
      const fields: Record<string, ReturnType<typeof fv>> = {
        name: fv(input.name ?? person?.name), company: fv(input.company ?? existing?.name), city: fv(input.city ?? existing?.city ?? null),
        website: fv(existing?.website ?? null),
      };
      const phones = [input.phone, ...(person?.mobiles ?? [])].filter(Boolean) as string[];
      phones.slice(0, 2).forEach((p, i) => { fields[`phone${i}`] = fv(p); fields[`phone${i}_kind`] = fv(/^\+?91?[6-9]/.test(p.replace(/\D/g, "").slice(-10)) ? "mobile" : "landline"); });
      [input.email, ...(person?.emails ?? [])].filter(Boolean).slice(0, 2).forEach((e, i) => { fields[`email${i}`] = fv(e as string); });
      b.captures.push({ id, capturedBy: rep, capturedAt: new Date().toISOString(), source: input.source, fields, note: null });
      log(b, rep, "log_note", id, `${input.source} note${existing ? ` about ${existing.name}` : ""}`);
      return commitCapture(b, id, { ...input, monthlyQty: input.monthlyQty, unitWeightKg: input.unitWeightKg });
    });
  },
});
