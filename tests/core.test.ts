import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone } from "../agent/lib/phone.ts";
import { validateGstin, makeGstin } from "../agent/lib/gstin.ts";
import { validateEmailSyntax, websiteDomain } from "../agent/lib/email.ts";
import { resolveDate } from "../agent/lib/dates.ts";
import { compareNames } from "../agent/lib/names.ts";
import { resolvePerson, resolveAccount, fitFellegiSunter, levels, type ERRecord } from "../agent/lib/entities.ts";
import { scoreLead } from "../agent/lib/score.ts";
import { evaluateSend, type AccountState, type OutboundDraft } from "../agent/lib/policy.ts";

// Fair day 2: Wed 2 Dec 2026, 15:30 IST
const FAIR = "2026-12-02T10:00:00Z";

test("phone: mobile, landline+STD, masked, too short, intl", () => {
  const m = normalizePhone("+91 98250 14521");
  assert.equal(m.kind, "mobile"); assert.equal(m.e164, "+919825014521");
  const l = normalizePhone("0281-2384512", "Rajkot");
  assert.equal(l.kind, "landline"); assert.equal(l.stdCity, "Rajkot"); assert.deepEqual(l.issues, []);
  const mis = normalizePhone("022 2345 6789", "Pune");
  assert.ok(mis.issues.some((i) => i.startsWith("std_city_mismatch")));
  const hidden = normalizePhone("98XXX X4521");
  assert.equal(hidden.kind, "partial"); assert.equal(hidden.e164, null);
  const short = normalizePhone("98250 1452");
  assert.equal(short.kind, "partial"); assert.equal(short.e164, null);
  assert.equal(normalizePhone("+49 151 2345 6789").kind, "intl");
});

test("gstin: checksum and state", () => {
  const g = makeGstin("24", "AABCK1234M");
  const r = validateGstin(g);
  assert.ok(r.valid); assert.equal(r.state, "Gujarat"); assert.equal(r.entityType, "company");
  const bad = g.slice(0, 14) + (g[14] === "A" ? "B" : "A");
  assert.equal(validateGstin(bad).valid, false);
});

test("email: free-mail is not a company key; EU → gdpr", () => {
  const g = validateEmailSyntax("vikram.desai@gmail.com");
  assert.ok(g.valid); assert.equal(g.companyDomain, null);
  const c = validateEmailSyntax("Vikram@SahyadriPumps.co.in ");
  assert.equal(c.companyDomain, "sahyadripumps.co.in");
  assert.ok(validateEmailSyntax("s.mendes@agri-import.pt").gdpr);
  assert.equal(websiteDomain("www.precitech.in/products"), "precitech.in");
});

test("dates: relative to photo time (Wed 2 Dec 2026)", () => {
  assert.equal(resolveDate("Tuesday", FAIR).date, "2026-12-08");
  assert.equal(resolveDate("by 15th", FAIR).date, "2026-12-15");
  assert.equal(resolveDate("1st", FAIR).date, "2027-01-01");
  assert.equal(resolveDate("kal", FAIR).date, "2026-12-03");
  assert.equal(resolveDate("Wed", FAIR).ambiguous, true);
  assert.equal(resolveDate("15/01", FAIR).date, "2027-01-15");
  const nov = resolveDate("November", FAIR);
  assert.equal(nov.date, null); assert.deepEqual(nov.window, { from: "2027-11-01", to: "2027-11-30" });
  assert.equal(resolveDate("agle hafte", FAIR).window?.from, "2026-12-07");
});

test("names: initials vs conflict", () => {
  assert.equal(compareNames("R. Krishnan", "Ramesh Krishnan"), "initials");
  assert.equal(compareNames("R. Krishnan", "S. Krishnan"), "conflict");
  assert.equal(compareNames("Mr. Vikram Desai", "Vikram Desai"), "exact");
});

const rec = (x: Partial<ERRecord> & { id: string }): ERRecord => ({ mobiles: [], landlines: [], emails: [], ...x });

test("ER: same mobile → merge, flags two reps", () => {
  const a = rec({ id: "c1", name: "Vikram Desai", company: "Sahyadri Pumps", mobiles: ["+919822012345"], capturedBy: "neha" });
  const b = rec({ id: "new", name: "Vikram Desai", company: "Sahyadri Pumps Pvt Ltd", mobiles: ["+919822012345"], capturedBy: "anil" });
  const d = resolvePerson(b, [a]);
  assert.equal(d.action, "merge");
  assert.ok(d.action === "merge" && d.flags.some((f) => f.startsWith("captured_by_two_reps")));
});

test("ER: same mobile but different name → propose, never merge", () => {
  const a = rec({ id: "c1", name: "Vikram Desai", mobiles: ["+919822012345"] });
  const b = rec({ id: "new", name: "Sunita Rao", mobiles: ["+919822012345"] });
  assert.equal(resolvePerson(b, [a]).action, "propose");
});

test("ER: two different R. Krishnans with different mobiles stay apart", () => {
  const a = rec({ id: "c1", name: "R. Krishnan", company: "Kaveri Valves", city: "Coimbatore", mobiles: ["+919443011111"] });
  const b = rec({ id: "new", name: "R. Krishnan", company: "Krishna Agro Tools", city: "Salem", mobiles: ["+919443022222"] });
  assert.equal(resolvePerson(b, [a]).action, "new");
});

test("ER: person changed company keeps identity, flagged", () => {
  const a = rec({ id: "c1", name: "Arjun Mehra", company: "Bharat Flow Controls", mobiles: ["+919811000111"] });
  const b = rec({ id: "new", name: "Arjun Mehra", company: "Orbit Valves", mobiles: ["+919811000111"] });
  const d = resolvePerson(b, [a]);
  assert.ok(d.action === "merge" && d.flags.some((f) => f.startsWith("company_changed")));
});

test("ER: shared landline links company, not person", () => {
  const a = rec({ id: "a1", company: "Precitech Solutions", landlines: ["+912025550199"] });
  const b = rec({ id: "new", name: "Priya Kulkarni", company: "Precitech", landlines: ["+912025550199"] });
  assert.equal(resolveAccount(b, [a]).action, "same_account");
  assert.equal(resolvePerson(b, [a]).action, "new");
});

test("ER: EM fit runs and separates levels", () => {
  const recs: ERRecord[] = [
    rec({ id: "1", name: "Vikram Desai", company: "Sahyadri Pumps", city: "Pune" }),
    rec({ id: "2", name: "V. Desai", company: "Sahyadri Pumps", city: "Pune" }),
    rec({ id: "3", name: "Manoj Tiwari", company: "Tiwari Steel", city: "Ghaziabad" }),
    rec({ id: "4", name: "Ajay Mehta", company: "Shakti Castings Distributors", city: "Delhi" }),
    rec({ id: "5", name: "Sofia Mendes", company: "Agro Importa", city: "Porto" }),
  ];
  const vecs = [];
  for (let i = 0; i < recs.length; i++) for (let j = i + 1; j < recs.length; j++) vecs.push(levels(recs[i]!, recs[j]!));
  const { params } = fitFellegiSunter(vecs);
  assert.ok(params.name.different!.u > params.name.different!.m);
});

test("score: Vikram HOT with value range; supplier not a lead", () => {
  const s = scoreLead({ category: "buyer", productAsks: ["impeller castings"], monthlyQty: 2000, hasDatedAsk: true, title: "Purchase Manager", contactable: true });
  assert.equal(s.tier, "HOT"); assert.ok(s.estAnnualValueInr && s.estAnnualValueInr.low > 0);
  assert.equal(scoreLead({ category: "supplier", productAsks: [], hasDatedAsk: false, contactable: true }).tier, "NOT_A_LEAD");
});

const acct = (x: Partial<AccountState> = {}): AccountState => ({ ownerId: "deepak", coOwners: [], category: "buyer", tier: "WARM", doNotQuote: false, doNotContact: false, openConflict: false, isEu: false, lastSentAt: null, whatsappOptIn: false, contactVerifiedChannels: ["email"], ...x });
const draft = (x: Partial<OutboundDraft> = {}): OutboundDraft => ({ accountId: "a", contactId: "c", channel: "email", to: "x@y.com", body: "Thanks for visiting stall H4.", groundedFacts: ["asked about valve bodies"], ...x });

test("policy: do-not-quote blocks a price; cooldown; EU opt-out; approvers", () => {
  const now = "2026-12-05T05:00:00Z";
  assert.ok(evaluateSend(draft({ body: "Our rate is ₹420/kg" }), acct({ doNotQuote: true }), now).blocks.some((b) => b.startsWith("do-not-quote")));
  assert.ok(evaluateSend(draft(), acct({ lastSentAt: "2026-12-04T05:00:00Z" }), now).blocks.some((b) => b.startsWith("cooldown")));
  assert.ok(evaluateSend(draft(), acct({ isEu: true }), now).blocks.some((b) => b.startsWith("EU contact")));
  assert.equal(evaluateSend(draft({ groundedFacts: [] }), acct(), now).allowed, false);
  const ok = evaluateSend(draft(), acct(), now);
  assert.ok(ok.allowed); assert.deepEqual(ok.approvers, ["deepak"]);
  assert.deepEqual(evaluateSend(draft(), acct({ estAnnualHighInr: 50_00_000 }), now).approvers.sort(), ["deepak", "neha"]);
  assert.ok(evaluateSend(draft({ body: "We are IATF 16949 certified" }), acct(), now).blocks.some((b) => b.includes("IATF")));
  assert.ok(evaluateSend(draft({ channel: "whatsapp" }), acct({ contactVerifiedChannels: ["whatsapp"] }), now).blocks.some((b) => b.includes("opt-in")));
});

test("integrity invariants catch a completed masked phone, a two-person merge, an unapproved send", async () => {
  const { phoneInvariants, mergeInvariants, sendInvariants } = await import("../agent/lib/integrity.ts");
  const base = { captures: [], contacts: [], accounts: [], commitments: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {} };
  const ct = (x: object) => ({ id: "ct_1", accountId: "a", name: "R. Krishnan", title: null, mobiles: [], maskedPhones: [], landlines: [], emails: [], city: null, captureIds: [], capturedBy: [], purpose: "", doNotContact: false, whatsappOptIn: false, flags: [], ...x });
  assert.equal(phoneInvariants({ ...base, contacts: [ct({ mobiles: ["+919443043988"], maskedPhones: ["+91 94430 XXXXX"] })] } as never).length, 1);
  const cap = (id: string, name: string) => ({ id, capturedBy: "neha", capturedAt: "", source: "photo", fields: { name: { value: name, confidence: 1, status: "read" } } });
  assert.equal(mergeInvariants({ ...base, captures: [cap("c1", "Vikram Desai"), cap("c2", "Sunita Rao")], contacts: [ct({ captureIds: ["c1", "c2"] })] } as never).length, 1);
  assert.equal(mergeInvariants({ ...base, captures: [cap("c1", "Vikram Desai"), cap("c2", "Vikram Desai")], contacts: [ct({ captureIds: ["c1", "c2"] })] } as never).length, 0);
  const out = { id: "o1", status: "sent", approvers: ["neha", "anil"], approvals: [{ by: "anil", at: "2026-12-04T00:00:00Z" }], blocks: [], sentAt: "2026-12-04T01:00:00Z" };
  assert.equal(sendInvariants({ ...base, outbox: [out] } as never).length, 1);
});

test("grounding: cited facts must be in the notes; unapproved figures are blocked; ledger is redacted", async () => {
  const { verifyFacts, unapprovedClaims } = await import("../agent/lib/grounding.ts");
  const { redact } = await import("../agent/lib/store.ts");
  const ev = "Needs impeller castings, approx 2,000/month. Wants sample + quote by 15th. HOT. Vikram Desai Sahyadri Pumps";
  const r = verifyFacts(["impeller castings ~2000/month", "wants sample by 15th", "visited our Rajkot plant last year"], ev);
  assert.deepEqual(r.ungrounded, ["visited our Rajkot plant last year"]);
  assert.deepEqual(unapprovedClaims("Samples in 15-25 days; capacity 60 tonnes a month."), []);
  assert.equal(unapprovedClaims("We can deliver samples in 7 days and guarantee 99% on-time.").length, 2);
  assert.deepEqual(unapprovedClaims("for your 2000 pieces a month", [2000]), []);
  const red = redact("merged on mobile +91 98220 41736 and vikram.desai@sahyadripumps.example");
  assert.ok(!red.includes("41736") && !red.includes("vikram.desai@"), red);
  assert.ok(!redact("merged into ct_001 on mobile +919822041736").includes("41736"), "compact +91 number must be redacted");
  assert.ok(redact("approx 2,000/month, sample by 15th").includes("2,000"), "quantities are not phone numbers");
});
