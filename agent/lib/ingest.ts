// Card + note → validated, resolved records in the book.
// Stage 1 (stageCapture): validate a CardRead, store it as a pending capture.
// Stage 2 (commitCapture): with the rep's note signals, resolve person and
//   company, record promises with resolved dates, score, flag conflicts.
// All judgement here is deterministic and returned with reasons.

import type { CardRead } from "./card_schema.ts";
import { normalizePhone, type PhoneResult } from "./phone.ts";
import { validateGstin } from "./gstin.ts";
import { validateEmailSyntax, websiteDomain } from "./email.ts";
import { resolveDate } from "./dates.ts";
import { resolveAccount, resolvePerson, type ERRecord } from "./entities.ts";
import { scoreLead, type Category, type LeadSignals } from "./score.ts";
import { sameCommitment } from "./commitments.ts";
import { groundQuantity, monthlyQuantityIn } from "./quantity.ts";
import { log, nextId, type Account, type Book, type Capture, type Commitment, type Contact, type FieldValue } from "./store.ts";

export interface StagedCapture {
  captureId: string;
  summary: string;
  phones: PhoneResult[];
  emails: { email: string; companyDomain: string | null; freeMail: boolean; gdpr: boolean }[];
  gstin: { value: string | null; valid: boolean; issues: string[] } | null;
  warnings: string[];
}

const fv = (value: string | null, confidence: number, status: FieldValue["status"], extra: Partial<FieldValue> = {}): FieldValue => ({ value, confidence, status, ...extra });

export function stageCapture(b: Book, read: CardRead, disagreements: string[], opts: { capturedBy: string; capturedAt: string; attachmentPath?: string; source?: Capture["source"] }): StagedCapture {
  const warnings: string[] = [];
  if (read.cardCount > 1) warnings.push(`${read.cardCount} cards in one photo: only the centre card was read; send the others separately`);
  const phones = read.phones.filter((p) => p.label !== "fax").map((p) => {
    const r = normalizePhone(p.printed, read.city ?? undefined);
    if (p.hiddenDigits && r.kind !== "partial" && r.e164) {
      // The reader flagged doubt even though digits came back complete: do not trust it.
      return { ...r, kind: "partial" as const, e164: null, issues: [...r.issues, "reader_flagged_hidden_digits"] };
    }
    return r;
  });
  const emails = read.emails.map((e) => validateEmailSyntax(e)).filter((e) => e.valid).map((e) => ({ email: e.email!, companyDomain: e.companyDomain, freeMail: e.freeMail, gdpr: e.gdpr }));
  const badEmails = read.emails.filter((e) => !validateEmailSyntax(e).valid);
  if (badEmails.length) warnings.push(`unusable email(s): ${badEmails.join(", ")}`);
  const g = read.gstin ? validateGstin(read.gstin) : null;
  if (g && !g.valid) warnings.push(`GSTIN failed validation (${g.issues.join("; ")}): ignored as a key`);
  for (const p of phones) if (p.issues.length) warnings.push(`phone ${p.display}: ${p.issues.join("; ")}`);
  warnings.push(...disagreements.map((d) => `two reads disagree: ${d}`));

  const conf = (field: string) => disagreements.some((d) => d.startsWith(field)) ? 0.5 : 0.95;
  const fields: Record<string, FieldValue> = {
    name: read.name ? fv(read.name, conf("name"), "read", { script: "latin" }) : fv(null, 1, "absent"),
    nameNative: read.nameNative ? fv(read.nameNative, 0.8, "read", { script: read.scripts.find((s) => s !== "latin") ?? null }) : fv(null, 1, "absent"),
    title: read.title ? fv(read.title, conf("title"), "read") : fv(null, 1, "absent"),
    company: read.company ? fv(read.company, conf("company"), "read") : fv(null, 1, "absent"),
    website: read.website ? fv(read.website, conf("website"), "read") : fv(null, 1, "absent"),
    city: read.city ? fv(read.city, 0.9, "read") : fv(null, 1, "absent"),
    country: read.country ? fv(read.country, 0.9, "read") : fv(null, 1, "absent"),
    address: read.address ? fv(read.address, 0.85, "read") : fv(null, 1, "absent"),
    gstin: g ? (g.valid ? fv(g.gstin, 0.99, "read") : fv(null, 0, "partial", { masked: read.gstin })) : fv(null, 1, "absent"),
    nativeText: read.nativeText ? fv(read.nativeText, 0.8, "read") : fv(null, 1, "absent"),
    handwriting: read.handwriting ? fv(read.handwriting, 0.7, "read") : fv(null, 1, "absent"),
    otherText: read.otherText?.length ? fv(read.otherText.join(" · "), 0.85, "read") : fv(null, 1, "absent"),
  };
  phones.forEach((p, i) => {
    fields[`phone${i}`] = p.e164 ? fv(p.e164, 0.95, "read", { masked: null }) : fv(null, 0, p.kind === "partial" ? "partial" : "unreadable", { masked: p.display });
    fields[`phone${i}_kind`] = fv(p.kind, 1, "read");
  });
  emails.forEach((e, i) => { fields[`email${i}`] = fv(e.email, 0.95, "read"); });

  const id = nextId(b, "cap");
  b.captures.push({ id, capturedBy: opts.capturedBy, capturedAt: opts.capturedAt, source: opts.source ?? "photo", attachmentPath: opts.attachmentPath, fields, note: null });
  log(b, opts.capturedBy, "stage_capture", id, `${read.name ?? "(no name)"} / ${read.company ?? "(no company)"}; ${warnings.length} warnings`);

  const summary = [
    `${read.name ?? "(no person name)"}${read.title ? `, ${read.title}` : ""} — ${read.company ?? "(no company)"}${read.city ? `, ${read.city}` : ""}`,
    `phones: ${phones.map((p) => `${p.display} [${p.kind}${p.stdCity ? `, ${p.stdCity}` : ""}]`).join("; ") || "none"}`,
    `emails: ${emails.map((e) => e.email + (e.freeMail ? " (free-mail)" : "")).join(", ") || "none"}`,
  ].join("\n");
  return { captureId: id, summary, phones, emails, gstin: g ? { value: g.gstin, valid: g.valid, issues: g.issues } : null, warnings };
}

export interface PromiseIn { kind: Commitment["kind"]; what: string; datePhrase: string | null; promisedBy?: string | null; sourceSnippet: string }

export interface NoteSignals {
  note: string;
  category: Category;
  categoryEvidence: string[];
  productAsks: string[];
  monthlyQty?: number | null;
  unitWeightKg?: number | null;
  promises: PromiseIn[];
  interestWords?: string[];
  repTemperature?: "hot" | "warm" | "cold" | null;
  whatsappOk?: boolean;
  competitorQuestions?: string[];
  supplierOffers?: string | null;
  capturedAt?: string | null;
}

export interface CommitResult {
  quantityChecks: string[];
  contactId: string | null;
  accountId: string;
  personDecision: string;
  accountDecision: string;
  commitments: { id: string; what: string; due: string | null; window: { from: string; to: string } | null; rule: string; ambiguous: boolean; promisedBy: string; buyerSide?: boolean }[];
  score: ReturnType<typeof scoreLead>;
  conflict: { reps: string[]; detail: string } | null;
  proposals: string[];
  routing: string;
  needsFromRep: string[];
  confirmWithBuyer?: string[];
}

function toER(c: Contact, a: Account | undefined): ERRecord {
  return { id: c.id, name: c.name, company: a?.name ?? null, title: c.title, mobiles: c.mobiles, landlines: c.landlines, emails: c.emails, companyDomain: a?.companyDomain ?? null, gstin: a?.gstin ?? null, city: c.city, capturedBy: c.capturedBy[0] };
}
function acctER(a: Account): ERRecord {
  return { id: a.id, name: null, company: a.name, mobiles: [], landlines: a.landlines, emails: [], companyDomain: a.companyDomain, gstin: a.gstin, city: a.city };
}

export function commitCapture(b: Book, captureId: string, signalsIn: NoteSignals): CommitResult {
  const cap = b.captures.find((c) => c.id === captureId);
  if (!cap) throw new Error(`unknown capture ${captureId}`);
  // Quantity grounding: the model may propose a monthly volume, code accepts it only if the
  // note says it (Hinglish/Devanagari aware). Missing-but-present volumes are filled in by code.
  const qtyNotes: string[] = [];
  const s: NoteSignals = { ...signalsIn };
  // The capture time anchors every relative date ("Tue", "kal"). Prefer the time the rep
  // stated (in the note or passed explicitly) over "now", which is only when it was uploaded.
  const stated = statedCaptureTime(s.capturedAt ?? null, s.note);
  if (stated && cap.capturedAt !== stated) { log(b, cap.capturedBy, "capture_time", cap.id, `anchored to ${stated} (was ${cap.capturedAt})`); cap.capturedAt = stated; }
  // What the card itself prints outranks the model's guess when it means do-not-quote.
  const byCard = categoryFromCardText([cap.fields.otherText?.value, cap.fields.address?.value, cap.fields.handwriting?.value, cap.fields.company?.value, cap.fields.title?.value].filter(Boolean).join(" · "), s.category);
  if (byCard) { s.category = byCard.category; s.categoryEvidence = [...(s.categoryEvidence ?? []), byCard.evidence]; }
  if (s.monthlyQty != null && !groundQuantity(s.note, s.monthlyQty)) {
    qtyNotes.push(`quantity ${s.monthlyQty} not found in the note; ignored (ask the rep)`);
    s.monthlyQty = null;
  }
  if (s.monthlyQty == null) {
    const q = monthlyQuantityIn(s.note);
    if (q !== null) { s.monthlyQty = q; qtyNotes.push(`monthly quantity ${q} read from the note by code`); }
  }
  // Promise backstop: "call Tue" / "call kal" in the note is a promise even if the model folded it
  // into another one. Code adds it so it gets a reminder (like quantity grounding above).
  const callPhrase = s.note.match(/\bcall\b[^.;\n]{0,15}?\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\bcall\b[^.;\n]{0,15}?\b(kal|tomorrow|parso|parson|next week|agle hafte)\b/i);
  if (callPhrase && !(s.promises ?? []).some((p) => p.kind === "call")) {
    const when = (callPhrase[1] ?? callPhrase[2])!;
    s.promises = [...(s.promises ?? []), { kind: "call", what: `call ${cap.fields.name?.value ?? cap.fields.company?.value ?? "the buyer"}`, datePhrase: when, promisedBy: null, sourceSnippet: callPhrase[0] }];
    qtyNotes.push(`call promise "${callPhrase[0]}" added by code (not in the extracted promises)`);
  }
  cap.note = s.note;
  cap.signals = { productAsks: s.productAsks, monthlyQty: s.monthlyQty ?? null, unitWeightKg: s.unitWeightKg ?? null, interestWords: s.interestWords ?? [], repTemperature: s.repTemperature ?? null };
  const f = cap.fields;
  const val = (k: string) => f[k]?.value ?? null;
  const phoneKeys = Object.keys(f).filter((k) => /^phone\d+$/.test(k));
  const mobiles = phoneKeys.filter((k) => val(`${k}_kind`) === "mobile" && val(k)).map((k) => val(k)!);
  const landlines = phoneKeys.filter((k) => val(`${k}_kind`) === "landline" && val(k)).map((k) => val(k)!);
  const masked = phoneKeys.filter((k) => f[k]?.status === "partial").map((k) => f[k]!.masked!).filter(Boolean);
  const emails = Object.keys(f).filter((k) => /^email\d+$/.test(k)).map((k) => val(k)!).filter(Boolean);
  const emailInfo = emails.map((e) => validateEmailSyntax(e));
  const companyDomain = emailInfo.find((e) => e.companyDomain)?.companyDomain ?? (val("website") ? websiteDomain(val("website")!) : null);
  const isEu = emailInfo.some((e) => e.gdpr) || /\b(portugal|spain|germany|france|italy|netherlands|poland|belgium|austria|ireland|denmark|sweden|finland|greece|czech|hungary|romania)\b/i.test(val("country") ?? "");

  const incoming: ERRecord = { id: "incoming", name: val("name"), company: val("company"), title: val("title"), mobiles, landlines, emails, companyDomain, gstin: val("gstin"), city: val("city"), capturedBy: cap.capturedBy };
  const proposals: string[] = [];

  // --- company
  const acctDecision = resolveAccount(incoming, b.accounts.map(acctER));
  let account: Account;
  if (acctDecision.action === "same_account") {
    account = b.accounts.find((a) => a.id === acctDecision.targetId)!;
  } else {
    account = {
      id: nextId(b, "acct"), name: val("company"), companyDomain, website: val("website"), gstin: val("gstin"), landlines, city: val("city"),
      category: s.category, categoryEvidence: s.categoryEvidence, ownerId: null, coOwners: [], tier: null, scoreReasons: [], estAnnualInr: null,
      doNotQuote: false, isEu, openConflict: false, lastSentAt: null, notes: [],
    };
    b.accounts.push(account);
    if (acctDecision.action === "propose_account") {
      const pid = nextId(b, "prop");
      b.proposals.push({ id: pid, level: "company", incomingId: account.id, targetId: acctDecision.targetId!, score: 0.7, evidence: acctDecision.evidence, against: [], status: "open" });
      proposals.push(`${pid}: company "${account.name}" may be the same as ${acctDecision.targetId} (${acctDecision.evidence.join("; ")})`);
    }
  }
  for (const l of landlines) if (!account.landlines.includes(l)) account.landlines.push(l);
  account.companyDomain ??= companyDomain; account.gstin ??= val("gstin"); account.website ??= val("website"); account.isEu ||= isEu;
  if (account.category === "unknown" && s.category !== "unknown") { account.category = s.category; account.categoryEvidence = s.categoryEvidence; }

  // --- person
  let contact: Contact | null = null;
  let personDecision = "no person on card";
  if (val("name") || mobiles.length || emails.some((e) => !/^(info|sales|contact|enquiry|admin|office|export)@/.test(e))) {
    const d = resolvePerson(incoming, b.contacts.map((c) => toER(c, b.accounts.find((a) => a.id === c.accountId))));
    if (d.action === "merge") {
      contact = b.contacts.find((c) => c.id === d.targetId)!;
      personDecision = `merged into ${contact.id} on ${d.key}${d.flags.length ? ` [${d.flags.join("; ")}]` : ""}`;
      for (const flag of d.flags) if (!contact.flags.includes(flag)) contact.flags.push(flag);
      if (contact.accountId !== account.id) {
        const old = b.accounts.find((a) => a.id === contact!.accountId);
        if (d.flags.some((x) => x.startsWith("company_changed"))) { contact.flags.push(`moved from account ${old?.id} (${old?.name})`); contact.accountId = account.id; }
        else { // same person, account split by bad keys → use the existing account
          b.accounts = b.accounts.filter((a) => a.id !== account.id || b.contacts.some((c) => c.accountId === account.id));
          account = old ?? account;
        }
      }
    } else {
      contact = {
        id: nextId(b, "ct"), accountId: account.id, name: val("name"), nameNative: val("nameNative"), title: val("title"),
        mobiles, maskedPhones: masked, landlines, emails, city: val("city"), captureIds: [], capturedBy: [],
        purpose: `business card handed to ${cap.capturedBy} at the fair on ${cap.capturedAt.slice(0, 10)} for follow-up on: ${s.productAsks.join(", ") || "general enquiry"}`,
        doNotContact: false, whatsappOptIn: false, flags: [],
      };
      b.contacts.push(contact);
      personDecision = d.action === "new" ? `new contact ${contact.id} (${d.evidence.join("; ")})` : `new contact ${contact.id}, possible duplicate of ${d.targetId}`;
      if (d.action === "propose") {
        const pid = nextId(b, "prop");
        b.proposals.push({ id: pid, level: "person", incomingId: contact.id, targetId: d.targetId, score: d.score, evidence: d.evidence, against: d.against, status: "open" });
        proposals.push(`${pid}: ${contact.name} may be the same person as ${d.targetId} (p=${d.score}; for: ${d.evidence.join(", ")}; against: ${d.against.join(", ") || "none"})`);
      }
    }
    for (const m of mobiles) if (!contact.mobiles.includes(m)) contact.mobiles.push(m);
    for (const e of emails) if (!contact.emails.includes(e)) contact.emails.push(e);
    // Where each value came from. A card value is "verified" only when both independent reads agreed
    // (confidence ≥ 0.9); a value the rep typed or said is the rep's word. Keyed by the value itself.
    const src = cap.source === "photo" ? "card" : cap.source === "voice" ? "voice" : "rep";
    const fieldOf = (v: string) => Object.entries(cap.fields).find(([k, f]) => !k.endsWith("_kind") && f?.value && (f.value === v || f.value.replace(/[^\d+]/g, "").endsWith(v.slice(-10))))?.[1];
    for (const v of [...mobiles, ...emails]) {
      contact.fieldSources ??= {};
      if (contact.fieldSources[v]?.verified) continue;
      const f = fieldOf(v);
      contact.fieldSources[v] = { source: src, verified: src !== "card" || (f?.confidence ?? 0) >= 0.9, at: cap.capturedAt, by: cap.capturedBy };
    }
    for (const m of masked) if (!contact.maskedPhones.includes(m)) contact.maskedPhones.push(m);
    if (!contact.captureIds.includes(cap.id)) contact.captureIds.push(cap.id);
    if (!contact.capturedBy.includes(cap.capturedBy)) contact.capturedBy.push(cap.capturedBy);
    if (s.whatsappOk && contact.mobiles.length) contact.whatsappOptIn = true;
    if (val("name") && contact.name && val("name")!.length > contact.name.length) contact.name = val("name");
    contact.nameNative ??= val("nameNative");
  }
  cap.contactId = contact?.id; cap.accountId = account.id;

  // --- ownership & conflict
  const reps = new Set<string>([...b.captures.filter((c) => c.accountId === account.id).map((c) => c.capturedBy)]);
  // Once Neha has settled who leads, the same team logging more notes or replies is not a new conflict;
  // only a rep who wasn't part of the settlement re-opens it.
  const settled = b.ledger.some((l) => l.action === "resolve_conflict" && l.subject === account.id);
  const newcomer = !!account.ownerId && account.ownerId !== cap.capturedBy && !account.coOwners.includes(cap.capturedBy);
  if (!account.ownerId) account.ownerId = cap.capturedBy;
  else if (account.ownerId !== cap.capturedBy && !account.coOwners.includes(cap.capturedBy)) account.coOwners.push(cap.capturedBy);

  // --- commitments
  const commitments: CommitResult["commitments"] = [];
  for (const p of s.promises) {
    const by = p.promisedBy ?? cap.capturedBy;
    const r = p.datePhrase ? resolveDate(p.datePhrase, cap.capturedAt) : { date: null, window: null, rule: "no date given", ambiguous: true };
    const draft = { accountId: account.id, promisedBy: by, kind: p.kind, what: p.what };
    const existing = b.commitments.find((c) => sameCommitment(c, draft));
    if (existing) { commitments.push({ id: existing.id, what: existing.what, due: existing.due, window: existing.dueWindow, rule: "already recorded", ambiguous: false, promisedBy: by }); continue; }
    const id = nextId(b, "cmt");
    b.commitments.push({ id, accountId: account.id, contactId: contact?.id ?? null, promisedBy: by, kind: p.kind, what: p.what, due: r.date, dueWindow: r.window, dueRule: r.rule, sourceSnippet: p.sourceSnippet, status: "open", createdAt: cap.capturedAt });
    commitments.push({ id, what: p.what, due: r.date, window: r.window, rule: r.rule, ambiguous: r.ambiguous, promisedBy: by, buyerSide: p.kind === "visit" && !!r.window });
  }

  let conflict: CommitResult["conflict"] = null;
  if (reps.size > 1 && (!settled || newcomer)) {
    const open = b.commitments.filter((c) => c.accountId === account.id && c.status === "open");
    const detail = `${[...reps].join(" and ")} both met ${account.name ?? "this company"}; open promises: ${open.map((c) => `${c.promisedBy}: ${c.what}${c.due ? ` by ${c.due}` : ""}`).join("; ") || "none"}`;
    conflict = { reps: [...reps], detail };
    account.openConflict = true; account.conflictNote = detail;
  }

  // --- category-specific routing
  let routing = "sales follow-up";
  if (s.category === "supplier") {
    b.suppliers.push({ name: [val("name"), val("company") ? `(${val("company")})` : null].filter(Boolean).join(" "), contact: mobiles[0] ?? emails[0] ?? landlines[0] ?? masked[0] ?? "", offers: s.supplierOffers ?? s.note, capturedBy: cap.capturedBy });
    routing = "supplier list for the purchase team (not a sales lead)";
  }
  if (s.category === "competitor" || s.category === "competitor_channel") {
    account.doNotQuote = true;
    b.intel.push({ about: val("company") ?? val("name") ?? "unknown", note: `Asked: ${(s.competitorQuestions ?? []).join("; ") || s.note}`, capturedBy: cap.capturedBy, at: cap.capturedAt });
    routing = "do-not-quote; questions logged as competitor intel";
  }

  // --- score: from ALL captures of this account (two reps' notes add up; a later, thinner
  // note must not erase an earlier HOT signal)
  const caps = b.captures.filter((c) => c.accountId === account.id);
  const sig = caps.map((c) => c.signals).filter((x): x is NonNullable<typeof x> => !!x);
  const titles = b.contacts.filter((c) => c.accountId === account.id).map((c) => c.title).filter((t): t is string => !!t);
  const temps = sig.map((x) => x.repTemperature);
  const signals: LeadSignals = {
    category: account.category,
    productAsks: [...new Set(sig.flatMap((x) => x.productAsks))],
    monthlyQty: Math.max(0, ...sig.map((x) => x.monthlyQty ?? 0)) || null,
    unitWeightKg: sig.map((x) => x.unitWeightKg).find((x) => x != null) ?? null,
    hasDatedAsk: b.commitments.some((c) => c.accountId === account.id && c.status === "open" && (c.due || c.dueWindow)),
    title: titles.find((t) => /purchase|director|proprietor|owner|head|manager|partner|gm|ceo|md/i.test(t)) ?? titles[0] ?? null,
    interestWords: [...new Set(sig.flatMap((x) => x.interestWords ?? []))],
    isExport: account.isEu || account.category === "export_buyer",
    repTemperature: temps.includes("hot") ? "hot" : temps.includes("warm") ? "warm" : temps.includes("cold") ? "cold" : null,
    contactable: b.contacts.some((c) => c.accountId === account.id && (c.mobiles.length || c.emails.length)) || account.landlines.length > 0,
  };
  const score = scoreLead(signals);
  account.tier = score.tier; account.scoreReasons = score.reasons; account.estAnnualInr = score.estAnnualValueInr ?? account.estAnnualInr;

  const needsFromRep: string[] = [...qtyNotes.filter((n) => n.includes("ask the rep"))];
  if (masked.length && !mobiles.length) needsFromRep.push(`phone partly hidden (${masked.join(", ")}): confirm the number, or choose another route`);
  // A buyer's own travel window ("Visiting India in Nov?") can only be confirmed by the buyer:
  // it goes into the first message, not into a question to the rep.
  const repSide = commitments.filter((c) => c.ambiguous && !c.buyerSide);
  const confirmWithBuyer = commitments.filter((c) => c.ambiguous && c.buyerSide).map((c) => `${c.what} (${c.rule}): ask the buyer in the first message`);
  if (repSide.length) needsFromRep.push(`confirm date for: ${repSide.map((c) => `${c.what} (${c.rule})`).join("; ")}`);
  if (account.category === "unknown") needsFromRep.push(account.website || account.companyDomain
    ? `category unknown: research ${account.website ?? account.companyDomain} with company_researcher first; ask the rep only if that is inconclusive`
    : "is this company a buyer, supplier or competitor?");

  log(b, cap.capturedBy, "commit_capture", cap.id, `${personDecision}; account ${account.id} ${acctDecision.action}; ${commitments.length} promises; tier ${score.tier}`);
  return { quantityChecks: qtyNotes, contactId: contact?.id ?? null, accountId: account.id, personDecision, accountDecision: `${acctDecision.action}${acctDecision.key ? ` on ${acctDecision.key}` : ""}`, commitments, score, conflict, proposals, routing, needsFromRep, confirmWithBuyer };
}


/** A stated collection time: an explicit ISO time, or "card from 3 Dec" style, in the rep's message. */
export function statedCaptureTime(explicit: string | null, note: string): string | null {
  const ok = (x: string) => !Number.isNaN(Date.parse(x)) && Date.parse(x) <= Date.now() + 3_600_000;
  if (explicit && ok(explicit)) return new Date(explicit).toISOString();
  const iso = note.match(/\b(20\d\d-\d\d-\d\dT\d\d:\d\d(?::\d\d)?(?:Z|[+-]\d\d:?\d\d)?)/);
  if (iso && ok(iso[1]!)) return new Date(iso[1]!).toISOString();
  return null;
}

/**
 * Deterministic category from printed card text. Only two rules, both conservative:
 *  - a distributor / dealer / agent OF a castings, forging or machining maker is a competitor's
 *    channel (do-not-quote), whatever the model guessed: quoting them leaks our prices;
 *  - a raw-material dealer ("Dealers in MS/SS bars") is a supplier, but only when the model
 *    said "unknown" (a trader can also be a real buyer, and the rep's note decides that).
 */
export function categoryFromCardText(text: string, current: NoteSignals["category"]): { category: NoteSignals["category"]; evidence: string } | null {
  if (!text) return null;
  const channel = text.match(/\b(authori[sz]ed\s+(?:distributor|dealer|agent|stockist|channel partner)|(?:distributor|dealer|agent|stockist)s?\s+(?:of|for))\b[^·\n]{0,80}/i);
  if (channel && /cast|foundr|forg|machin|precision/i.test(channel[0]) && current !== "competitor" && current !== "competitor_channel" && current !== "supplier")
    return { category: "competitor_channel", evidence: `card prints "${channel[0].trim()}" (code rule: competitor's channel → do-not-quote)` };
  const material = text.match(/\b(dealers?\s+in|stockists?\s+of|traders?\s+(?:in|of)|suppliers?\s+of)\b[^·\n]{0,80}/i);
  if (material && /\b(MS|SS|steel|bars?|ingots?|scrap|pig iron|ferro|alloys?|sand|resin|coke|bearings|hardware)\b/i.test(material[0]) && current === "unknown")
    return { category: "supplier", evidence: `card prints "${material[0].trim()}" (code rule: raw-material dealer → supplier)` };
  return null;
}
