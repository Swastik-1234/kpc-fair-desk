import { defineTool } from "eve/tools";
import { z } from "zod";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { load } from "../lib/store.ts";
import { repName } from "../lib/team.ts";

const csvCell = (v: unknown) => { const s = v === null || v === undefined ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export default defineTool({
  description: "Export the lead book as CSV (for Google Sheets / any CRM import) or vCard (to save contacts on a phone). Masked phone numbers are exported masked, never as numbers.",
  inputSchema: z.object({ format: z.enum(["csv", "vcard"]), onlyRep: z.enum(["neha", "anil", "deepak", "ravi"]).optional() }),
  async execute({ format, onlyRep }) {
    const b = load();
    const dir = resolve(process.env.EXPO_EXPORT_DIR ?? "data/runtime/exports");
    mkdirSync(dir, { recursive: true });
    const rows = b.contacts.map((c) => ({ c, a: b.accounts.find((a) => a.id === c.accountId)! })).filter(({ a }) => !onlyRep || a.ownerId === onlyRep);
    let file: string;
    if (format === "csv") {
      const header = ["account_id", "company", "category", "tier", "owner", "co_owners", "est_value_low_inr", "est_value_high_inr", "contact_id", "name", "name_native", "title", "mobiles", "masked_phones", "landlines", "emails", "city", "do_not_quote", "do_not_contact", "open_promises", "next_due", "purpose"];
      const lines = rows.map(({ c, a }) => {
        const open = b.commitments.filter((x) => x.accountId === a.id && x.status === "open");
        const next = open.map((x) => x.due ?? x.dueWindow?.to).filter(Boolean).sort()[0] ?? "";
        return [a.id, a.name, a.category, a.tier, repName(a.ownerId), a.coOwners.map(repName).join("; "), a.estAnnualInr?.low, a.estAnnualInr?.high, c.id, c.name, c.nameNative, c.title, c.mobiles.join("; "), c.maskedPhones.join("; "), [...c.landlines, ...a.landlines].join("; "), c.emails.join("; "), c.city, a.doNotQuote, c.doNotContact, open.map((x) => `${x.what} (${x.promisedBy})`).join("; "), next, c.purpose].map(csvCell).join(",");
      });
      file = join(dir, `leads${onlyRep ? `-${onlyRep}` : ""}.csv`);
      writeFileSync(file, [header.join(","), ...lines].join("\n"));
    } else {
      const cards = rows.map(({ c, a }) => ["BEGIN:VCARD", "VERSION:3.0", `FN:${c.name ?? a.name ?? "Unknown"}`, a.name ? `ORG:${a.name}` : "", c.title ? `TITLE:${c.title}` : "", ...c.mobiles.map((m) => `TEL;TYPE=CELL:${m}`), ...[...c.landlines, ...a.landlines].map((l) => `TEL;TYPE=WORK:${l}`), ...c.emails.map((e) => `EMAIL:${e}`), `NOTE:Met at the fair by ${c.capturedBy.map(repName).join(", ")}. ${c.maskedPhones.length ? `Phone partly unreadable: ${c.maskedPhones.join(", ")}` : ""}`, "END:VCARD"].filter(Boolean).join("\r\n"));
      file = join(dir, `contacts${onlyRep ? `-${onlyRep}` : ""}.vcf`);
      writeFileSync(file, cards.join("\r\n"));
    }
    return { file, rows: rows.length };
  },
});
