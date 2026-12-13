import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.EXPO_STORE = join(mkdtempSync(join(tmpdir(), "expo-")), "book.json");

const { tx, reset, load } = await import("../agent/lib/store.ts");
const { stageCapture, commitCapture } = await import("../agent/lib/ingest.ts");
const { evaluateSend } = await import("../agent/lib/policy.ts");
const F = await import("./fixtures/cases.ts");

function ingest(c: { rep: string; at: string; read: import("../agent/lib/card_schema.ts").CardRead; signals: import("../agent/lib/ingest.ts").NoteSignals }) {
  return tx((b) => {
    const s = stageCapture(b, c.read, [], { capturedBy: c.rep, capturedAt: c.at });
    return { staged: s, result: commitCapture(b, s.captureId, c.signals) };
  });
}

beforeEach(() => reset());

test("Vikram: two reps, one contact, one account, four promises, conflict raised", () => {
  const n = ingest(F.vikramNeha);
  assert.equal(n.result.score.tier, "HOT");
  assert.ok(n.result.score.estAnnualValueInr);
  assert.equal(n.result.commitments[0]!.due, "2026-12-15");
  const a = ingest(F.vikramAnil);
  assert.match(a.result.personDecision, /^merged/);
  assert.equal(a.result.accountId, n.result.accountId);
  assert.ok(a.result.conflict && a.result.conflict.reps.includes("neha") && a.result.conflict.reps.includes("anil"));
  const call = a.result.commitments.find((c) => c.what.startsWith("call"));
  assert.equal(call?.due, "2026-12-08"); // the Tuesday after Thu 3 Dec
  const b = load();
  assert.equal(b.accounts[0]!.tier, "HOT", "Anil's thinner note must not erase Neha's HOT evidence");
  assert.equal(b.contacts.length, 1);
  assert.equal(b.accounts.length, 1);
  assert.equal(b.commitments.length, 4);
  assert.equal(b.accounts[0]!.ownerId, "neha");
  assert.deepEqual(b.accounts[0]!.coOwners, ["anil"]);
  // Policy: blocked until Neha resolves the conflict.
  const acct = b.accounts[0]!;
  const pol = evaluateSend({ accountId: acct.id, contactId: b.contacts[0]!.id, channel: "email", to: "vikram.desai@sahyadripumps.example", body: "Thank you for meeting us at the fair…", groundedFacts: ["impeller ~2000/month"] },
    { ownerId: acct.ownerId!, coOwners: acct.coOwners, category: acct.category, tier: acct.tier!, estAnnualHighInr: acct.estAnnualInr?.high, doNotQuote: acct.doNotQuote, doNotContact: false, openConflict: acct.openConflict, isEu: acct.isEu, lastSentAt: acct.lastSentAt, whatsappOptIn: true, contactVerifiedChannels: ["email", "whatsapp"] }, "2026-12-04T04:00:00Z");
  assert.ok(pol.blocks.some((x) => x.startsWith("unresolved conflict")));
  assert.ok(pol.approvers.includes("neha"));
});

test("Krishnan: masked phone kept masked, asks Deepak, no full mobile stored", () => {
  const k = ingest(F.krishnan);
  const b = load();
  const c = b.contacts[0]!;
  assert.deepEqual(c.mobiles, []);
  assert.equal(c.maskedPhones.length, 1);
  assert.match(c.maskedPhones[0]!, /X/);
  assert.equal(c.nameNative, "ர. கிருஷ்ணன்");
  assert.ok(k.result.needsFromRep.some((n) => n.startsWith("phone partly hidden")));
  assert.ok(c.emails.includes("krishnan@krishnanengg.example"));
  // "v. interested!!" says nothing about WHAT: category stays unknown and the rep is asked.
  assert.ok(k.result.needsFromRep.some((n) => n.includes("company_researcher first")));
});

test("Precitech: no person, company from landline+website, category unknown → ask/research", () => {
  const p = ingest(F.precitech);
  assert.equal(p.result.contactId, null);
  assert.ok(p.result.needsFromRep.some((n) => n.includes("research") && n.includes("precitech")));
  const a = load().accounts[0]!;
  assert.equal(a.companyDomain, "precitech.example");
  assert.equal(a.landlines.length, 1);
});

test("Sofia: export track, EU flag, November window (from the photo date)", () => {
  const s = ingest(F.sofia);
  const a = load().accounts[0]!;
  assert.equal(a.isEu, true);
  const visit = s.result.commitments.find((c) => c.what.includes("visit"));
  assert.deepEqual(visit?.window, { from: "2027-11-01", to: "2027-11-30" });
});

test("Tiwari: supplier list, not a lead", () => {
  const t = ingest(F.tiwari);
  assert.equal(t.result.score.tier, "NOT_A_LEAD");
  assert.match(t.result.routing, /supplier list/);
  assert.equal(load().suppliers.length, 1);
});

test("Ajay: do-not-quote + intel note; a priced draft is blocked", () => {
  ingest(F.ajay);
  const b = load();
  assert.equal(b.accounts[0]!.doNotQuote, true);
  assert.equal(b.intel.length, 1);
  const a = b.accounts[0]!;
  const pol = evaluateSend({ accountId: a.id, contactId: "x", channel: "email", to: "x@y.example", body: "Our rate is ₹420 per kg for CF8M", groundedFacts: ["asked rate"] },
    { ownerId: "anil", coOwners: [], category: a.category, tier: "NOT_A_LEAD", doNotQuote: true, doNotContact: false, openConflict: false, isEu: false, lastSentAt: null, whatsappOptIn: false, contactVerifiedChannels: ["email"] }, "2026-12-04T04:00:00Z");
  assert.ok(pol.blocks.some((x) => x.startsWith("do-not-quote")));
  assert.ok(pol.blocks.some((x) => x.startsWith("not a sales lead")));
});
