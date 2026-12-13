// The one JSON contract every card reader (Claude, local fine-tuned VLM,
// Sarvam second opinion) must produce. Shared by the agent, the benchmark
// and the fine-tuning data, so all readers are graded on the same thing.

import { z } from "zod";

export const PhoneSeen = z.object({
  printed: z.string().describe("Exactly as printed, with any hidden/unclear digit written as X. Never fill in a digit you cannot see."),
  label: z.enum(["mobile", "office", "fax", "whatsapp", "tollfree", "unknown"]).describe("What the card labels it as (M:, Tel:, Fax:, WhatsApp icon); 'unknown' if unlabelled"),
  hiddenDigits: z.boolean().describe("true if any digit is covered, cropped, blurred or otherwise not legible"),
});

export const CardRead = z.object({
  cardCount: z.number().int().describe("How many distinct business cards are visible in the photo"),
  name: z.string().nullable().describe("Person's name in Latin script as printed; null if no person name is printed"),
  nameNative: z.string().nullable().describe("Name in a non-Latin script if printed (Tamil/Gujarati/Devanagari), copied exactly; else null"),
  title: z.string().nullable(),
  company: z.string().nullable(),
  phones: z.array(PhoneSeen),
  emails: z.array(z.string()).describe("As printed; write X for illegible characters"),
  website: z.string().nullable(),
  gstin: z.string().nullable().describe("15-character GSTIN if printed; X for illegible characters"),
  address: z.string().nullable(),
  city: z.string().nullable(),
  country: z.string().nullable().describe("Country if stated or obvious from the address; else null"),
  scripts: z.array(z.enum(["latin", "devanagari", "tamil", "gujarati", "bengali", "telugu", "kannada", "malayalam", "gurmukhi", "other"])),
  nativeText: z.string().nullable().describe("Any non-Latin text lines copied exactly, else null"),
  handwriting: z.string().nullable().describe("Any handwritten note on the card, transcribed; else null"),
  otherText: z.array(z.string()).optional().describe("Every other printed line not captured above, copied exactly: taglines, 'Authorised distributor: …', 'Dealers in …', product lists, certifications"),
  unreadable: z.array(z.string()).describe("Fields you could see but not read reliably, e.g. 'phone[0] last 4 digits under thumb', 'email domain blurred'"),
});
export type CardRead = z.infer<typeof CardRead>;

export const CARD_READER_SYSTEM = `You transcribe ONE business card photo into JSON for a sales team.

Rules that matter more than completeness:
1. Copy what is printed. Do not correct, complete, or "fix" anything.
2. A digit or character you cannot see clearly (thumb, glare, crop, blur, fold) is written as X. Never guess it, even if the pattern looks obvious. A wrong phone number is worse than a missing one.
3. Use null for a field that is not on the card. Do not invent a name, title, or email from the company name or website.
4. Keep each phone's label (M/Mob, Tel/Ph/Off, Fax, WhatsApp icon). A fax number is not a phone.
5. Copy Tamil/Gujarati/Hindi text exactly in its own script in nameNative/nativeText. Put the Latin-script name in name only if it is printed in Latin.
6. If more than one card is visible, set cardCount and transcribe only the card nearest the centre.
7. List anything you saw but could not read in "unreadable".`;
