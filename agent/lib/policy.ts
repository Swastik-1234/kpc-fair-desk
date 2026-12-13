// Send policy: code, not prompt. Given an outbound draft and the account
// state, decide (a) whether it may be sent at all, (b) who must approve.
// The eve tools call this both in their approval `request` policy and again
// in `execute`, so a draft that changed after approval is re-checked.

import { SELLER } from "./facts.ts";
import { unapprovedClaims } from "./grounding.ts";

export interface OutboundDraft {
  accountId: string;
  contactId: string;
  channel: "email" | "whatsapp";
  to: string;                 // email address or E.164
  subject?: string;
  body: string;
  attachments?: string[];     // e.g. "iso_9001_certificate.pdf", "price_sheet_2026.pdf"
  groundedFacts: string[];    // facts from card/note the draft relies on (must be non-empty)
  buyerNumbers?: number[];    // numbers the buyer stated (quantities), allowed to be echoed back
  ccOwners?: string[];
}

export interface AccountState {
  ownerId: string;                    // salesperson id, e.g. "neha"
  coOwners: string[];
  category: string;
  tier: string;
  estAnnualHighInr?: number | null;
  doNotQuote: boolean;
  doNotContact: boolean;              // opted out / objected (DPDP s.7(a) ends on objection)
  openConflict: boolean;              // unresolved cross-rep conflict or merge proposal
  isEu: boolean;
  lastSentAt?: string | null;         // ISO; last outbound to ANY contact at this account
  whatsappOptIn: boolean;             // evidence the buyer agreed to WhatsApp (said so, gave mobile for it)
  contactVerifiedChannels: string[];  // channels with a complete, validated address
}

export interface PolicyResult {
  allowed: boolean;
  blocks: string[];
  approvers: string[];  // salesperson ids who must ALL approve
  reasons: string[];
}

const PRICE = /(₹|rs\.?\s?\d|inr\s?\d|\d+\s?(\/-|per\s?(kg|piece|pc|pcs|nos))|price\s?(list|sheet)|quotation|our rate|rate is|unit price|€\s?\d|eur\s?\d|usd\s?\d|\$\s?\d)/i;
const PRICE_ATTACHMENT = /(price|rate|quot)/i;
export const SALES_HEAD_ID = "neha";
export const COOLDOWN_DAYS = 3;
export const BIG_ACCOUNT_INR = 10_00_000; // ₹10 L/yr

/** Opt-out wording accepted for EU emails. Must accept the exact line the export-buyer skill prescribes (drift-tested). */
export function hasOptOut(body: string): boolean {
  return /opt[ -]?out|unsubscribe|no longer wish|prefer not to hear from us|reply\s*["“'‘]?\s*(no thanks|stop|remove)/i.test(body);
}

export function containsPrice(d: Pick<OutboundDraft, "body" | "subject" | "attachments">): boolean {
  return PRICE.test(`${d.subject ?? ""}\n${d.body}`) || (d.attachments ?? []).some((a) => PRICE_ATTACHMENT.test(a));
}

export function evaluateSend(d: OutboundDraft, a: AccountState, nowIso: string): PolicyResult {
  const blocks: string[] = [];
  const reasons: string[] = [];

  if (a.doNotContact) blocks.push("contact objected / opted out: suppressed for every rep and channel");
  if (["supplier", "competitor", "competitor_channel", "service_provider"].includes(a.category)) blocks.push(`not a sales lead (${a.category}); no sales follow-up`);
  if (a.doNotQuote && containsPrice(d)) blocks.push("do-not-quote account: draft contains a price, rate or price-sheet attachment");
  if (a.openConflict) blocks.push("unresolved conflict/merge on this account: the sales head must resolve it first");
  if (!d.groundedFacts.length) blocks.push("draft cites no booth fact (card/note); generic follow-ups are not sent");
  if (!a.contactVerifiedChannels.includes(d.channel)) blocks.push(`no verified ${d.channel} address for this contact`);
  if (d.channel === "whatsapp" && !a.whatsappOptIn) blocks.push("WhatsApp needs opt-in evidence; use email or ask the rep");
  if (d.channel === "email" && a.isEu && !hasOptOut(d.body)) blocks.push("EU contact: email must carry an opt-out line (GDPR/ePrivacy); use the line in export-buyer/references/eu-email-rules.md");
  if (a.lastSentAt) {
    const days = (Date.parse(nowIso) - Date.parse(a.lastSentAt)) / 86_400_000;
    if (days < COOLDOWN_DAYS) blocks.push(`cooldown: this account got a message ${days.toFixed(1)} days ago (min ${COOLDOWN_DAYS}); one voice per buyer`);
  }
  const unapproved = unapprovedClaims(`${d.subject ?? ""}\n${d.body}`, d.buyerNumbers ?? []);
  if (unapproved.length) blocks.push(`states figures not in company facts: ${unapproved.join(", ")} (only quote lead times/capacity from the company-facts skill)`);
  if (d.channel === "whatsapp") {
    const t = new Date(Date.parse(nowIso) + 330 * 60_000); const mins = t.getUTCHours() * 60 + t.getUTCMinutes();
    if (mins < 9 * 60 + 30 || mins > 20 * 60 + 30) blocks.push("outside 09:30–20:30 IST: hold WhatsApp messages until the morning (TRAI/DND practice)");
  }
  const claims = d.body.match(/\b(IATF\s?16949|AS\s?9100|ISO\s?14001|PED|ISO\s?45001)\b/gi);
  if (claims) blocks.push(`claims a certification we don't hold: ${[...new Set(claims)].join(", ")} (we hold ${SELLER.certifications.join(", ")})`);

  const approvers = new Set<string>([a.ownerId]);
  reasons.push(`owner ${a.ownerId} approves every send`);
  if ((a.estAnnualHighInr ?? 0) >= BIG_ACCOUNT_INR) { approvers.add(SALES_HEAD_ID); reasons.push("big account (≥ ₹10 L/yr est.) → sales head co-approves"); }
  if (a.coOwners.length) { approvers.add(SALES_HEAD_ID); reasons.push("more than one rep on this account → sales head co-approves"); }
  if (containsPrice(d)) { approvers.add(SALES_HEAD_ID); reasons.push("contains a price → sales head co-approves"); }
  if (a.isEu || a.category === "export_buyer") { approvers.add(SALES_HEAD_ID); reasons.push("export account → sales head co-approves"); }

  return { allowed: blocks.length === 0, blocks, approvers: [...approvers], reasons };
}
