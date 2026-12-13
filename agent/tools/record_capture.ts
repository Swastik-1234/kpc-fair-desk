import { defineTool } from "eve/tools";
import { z } from "zod";
import { bool, list, numOrNull, strOrNull } from "../lib/zod_lenient.ts";
import { commitCapture } from "../lib/ingest.ts";
import { tx } from "../lib/store.ts";
import { formatInr } from "../lib/score.ts";

const Promise_ = z.object({
  kind: z.enum(["sample", "quote", "call", "visit", "documents", "meeting", "other"]),
  what: z.string().describe("What exactly was promised, in short English even if the note was Hindi or Hinglish, e.g. 'impeller casting sample in CF8M'. The rep's own words go in sourceSnippet."),
  datePhrase: strOrNull().describe("The time phrase EXACTLY as written ('15th', 'Tue', 'kal', 'November'); null if none. Do not convert it to a date yourself."),
  promisedBy: z.preprocess((v) => (typeof v === "string" && /^(null|none|)$/i.test(v.trim()) ? null : v), z.enum(["neha", "anil", "deepak", "ravi"]).nullable()).describe("Who made the promise; null = the rep who sent the card"),
  sourceSnippet: z.string().describe("The words in the note this promise comes from"),
});

export default defineTool({
  description:
    "Record a staged capture with the rep's note. YOU extract the note's meaning into these fields; the code then resolves dates, " +
    "merges people/companies (only on hard keys; fuzzy matches become proposals), records promises, assigns ownership, detects " +
    "cross-rep conflicts, scores the lead and routes suppliers/competitors. Report its decisions to the rep as they are.",
  inputSchema: z.object({
    captureId: z.string(),
    note: z.string().describe("The rep's whole message verbatim (caption, text, or voice transcript), including any date or time they mention; empty string if none"),
    capturedAt: strOrNull().describe("When the card was collected, as ISO date-time, if the rep said (e.g. 'from 3 Dec afternoon'); else null. Relative dates ('Tue', 'kal') count from this."),
    category: z.enum(["buyer", "export_buyer", "supplier", "competitor", "competitor_channel", "service_provider", "unknown"])
      .describe("Use 'unknown' unless the card/note makes it clear. What the rep says they want from us outranks what the card says they do: a steel trader who asked to buy our flanges is a buyer. Supplier = wants to sell TO us. competitor_channel = distributor/agent of a competitor."),
    categoryEvidence: list(z.string()),
    productAsks: list(z.string()).describe("Products they asked about, in their words"),
    monthlyQty: numOrNull().describe("Recurring pieces per month if stated, else null. Never estimate."),
    unitWeightKg: numOrNull(),
    promises: list(Promise_).describe("Every promise or planned contact, including a buyer's own plan to visit or travel ('Visiting India in Nov?' → kind visit, datePhrase 'Nov', to confirm)"),
    interestWords: list(z.string()).describe("Interest markers as written ('v. interested!!', 'HOT', 'urgent')"),
    repTemperature: z.preprocess((v) => (typeof v === "string" ? (/^(hot|warm|cold)$/i.test(v.trim()) ? v.trim().toLowerCase() : null) : v ?? null), z.enum(["hot", "warm", "cold"]).nullable()),
    whatsappOk: bool().describe("true only if the note says the buyer is fine with WhatsApp / gave the number for WhatsApp"),
    competitorQuestions: list(z.string()),
    supplierOffers: strOrNull(),
  }),
  async execute(input) {
    const r = tx((b) => commitCapture(b, input.captureId, input));
    return {
      ...r,
      valueText: r.score.estAnnualValueInr ? `${formatInr(r.score.estAnnualValueInr.low)}–${formatInr(r.score.estAnnualValueInr.high)} per year (${r.score.estAnnualValueInr.working})` : null,
    };
  },
});
