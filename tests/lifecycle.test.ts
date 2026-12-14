import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book } from "../agent/lib/store.ts";
import {
  leadStage, expireDrafts, rejectDraft, editDraft, keepPromises, keepByMeeting, recordReply, recordOptOut,
  waivePromise, snoozePromise, promiseState, speedToLead, promisesByRep, funnel, recordSyncEvent,
} from "../agent/lib/lifecycle.ts";
import { dueSoon, overdue, decayed } from "../agent/lib/commitments.ts";
import { sendInvariants } from "../agent/lib/integrity.ts";

const NOW = "2026-12-13T06:00:00Z"; // 11:30 IST, Sun 13 Dec

function book(): Book {
  return {
    captures: [{ id: "cap_001", capturedBy: "anil", capturedAt: "2026-12-02T08:00:00Z", source: "photo", fields: {}, contactId: "ct_001", accountId: "acct_001" }],
    contacts: [{ id: "ct_001", accountId: "acct_001", name: "Vikram Rao", title: null, mobiles: ["+919825014521"], maskedPhones: [], landlines: [], emails: ["v@shree.example"], city: "Pune", captureIds: ["cap_001"], capturedBy: ["anil"], purpose: "fair follow-up", doNotContact: false, whatsappOptIn: true, flags: [] }],
    accounts: [{ id: "acct_001", name: "Shree Pumps", companyDomain: null, website: null, gstin: null, landlines: [], city: "Pune", category: "buyer", categoryEvidence: [], ownerId: "anil", coOwners: [], tier: "HOT", scoreReasons: [], estAnnualInr: null, doNotQuote: false, isEu: false, openConflict: false, lastSentAt: null, notes: [] }],
    commitments: [
      { id: "cmt_001", accountId: "acct_001", contactId: "ct_001", promisedBy: "anil", kind: "quote", what: "quote for impeller", due: "2026-12-10", dueWindow: null, dueRule: "", sourceSnippet: "quote by 10th", status: "open", createdAt: "2026-12-02T08:00:00Z" },
      { id: "cmt_002", accountId: "acct_001", contactId: "ct_001", promisedBy: "anil", kind: "call", what: "call Vikram", due: "2026-12-15", dueWindow: null, dueRule: "", sourceSnippet: "call Tue", status: "open", createdAt: "2026-12-02T08:00:00Z" },
    ],
    proposals: [],
    outbox: [{ id: "out_001", accountId: "acct_001", contactId: "ct_001", channel: "email", to: "v@shree.example", body: "Hello", attachments: [], groundedFacts: ["impeller"], draftedFor: "anil", status: "draft", blocks: [], approvers: ["anil"], approvals: [], idempotencyKey: "k", createdAt: "2026-12-09T06:00:00Z" }],
    suppliers: [], intel: [], ledger: [], counters: {}, syncLog: [],
  };
}

test("lead stage moves with activity: new → attempting → connected → qualified", () => {
  const b = book();
  assert.equal(leadStage(b, "acct_001").stage, "new");
  b.outbox[0]!.status = "sent"; b.outbox[0]!.sentAt = "2026-12-03T06:00:00Z";
  assert.equal(leadStage(b, "acct_001").stage, "attempting");
  recordReply(b, "acct_001", "anil", "whatsapp: wants quote", NOW);
  assert.equal(leadStage(b, "acct_001").stage, "connected");
  b.ledger.push({ at: NOW, actor: "anil", action: "book_meeting", subject: "acct_001", detail: "Call" });
  assert.equal(leadStage(b, "acct_001").stage, "qualified");
  b.accounts[0]!.category = "competitor_channel";
  assert.equal(leadStage(b, "acct_001").stage, "disqualified");
});

test("drafts expire after 72 h: cancelled, never sent, and logged", () => {
  const b = book();
  const gone = expireDrafts(b, NOW);
  assert.deepEqual(gone.map((o) => o.id), ["out_001"]);
  assert.equal(b.outbox[0]!.status, "expired");
  assert.ok(b.ledger.some((l) => l.action === "draft_expired"));
  // A fresh draft is untouched.
  const b2 = book(); b2.outbox[0]!.createdAt = "2026-12-12T06:00:00Z";
  assert.equal(expireDrafts(b2, NOW).length, 0);
});

test("reject records who and why; a sent message cannot be rejected", () => {
  const b = book();
  rejectDraft(b, "out_001", "neha", "too pushy for a first touch", NOW);
  assert.equal(b.outbox[0]!.status, "rejected");
  assert.deepEqual(b.outbox[0]!.rejections?.[0], { by: "neha", at: NOW, reason: "too pushy for a first touch" });
  const b2 = book(); b2.outbox[0]!.status = "sent";
  assert.throws(() => rejectDraft(b2, "out_001", "neha", "x"));
});

test("an edit keeps before/after and resets approvals", () => {
  const b = book(); b.outbox[0]!.approvals = [{ by: "anil", at: NOW }];
  editDraft(b, "out_001", "neha", "Hello Vikram", undefined, NOW);
  assert.equal(b.outbox[0]!.edits?.[0]?.before, "Hello");
  assert.equal(b.outbox[0]!.body, "Hello Vikram");
  assert.deepEqual(b.outbox[0]!.approvals, []);
});

test("promises close only with evidence and only on their own account", () => {
  const b = book();
  assert.equal(keepPromises(b, ["cmt_001"], "acct_999", "sent", "anil").length, 0);
  keepPromises(b, ["cmt_001"], "acct_001", "message out_001 sent", "anil");
  assert.equal(b.commitments[0]!.status, "done");
  const kept = keepByMeeting(b, "acct_001", "call", "call booked Tue 15 Dec", "anil");
  assert.equal(kept?.id, "cmt_002");
});

test("snooze hides a promise until the date, and a reply lifts it", () => {
  const b = book();
  snoozePromise(b, "cmt_001", "anil", "2026-12-20");
  assert.equal(promiseState(b.commitments[0]!, NOW), "snoozed");
  assert.equal(overdue(b, NOW).some((c) => c.id === "cmt_001"), false);
  recordReply(b, "acct_001", "anil", "replied", NOW);
  assert.equal(promiseState(b.commitments[0]!, NOW), "overdue");
});

test("waiving needs a reason", () => {
  const b = book();
  assert.throws(() => waivePromise(b, "cmt_001", "anil", " "));
  waivePromise(b, "cmt_001", "anil", "buyer said no quote needed");
  assert.equal(promiseState(b.commitments[0]!, NOW), "waived");
});

test("opt-out suppresses the person, withdraws open drafts, and a later send is a violation", () => {
  const b = book();
  const r = recordOptOut(b, "ct_001", "anil", 'whatsapp: "please don\'t message me"', NOW);
  assert.deepEqual(r.withdrawn, ["out_001"]);
  assert.equal(b.contacts[0]!.doNotContact, true);
  assert.equal(leadStage(b, "acct_001").stage, "disqualified");
  assert.equal(decayed(b, NOW).length, 0);
  b.outbox.push({ ...b.outbox[0]!, id: "out_002", status: "sent", sentAt: "2026-12-13T07:00:00Z", approvals: [{ by: "anil", at: "2026-12-13T06:30:00Z" }] });
  assert.ok(sendInvariants(b).some((v) => v.includes("opted out")));
});

test("speed to lead, promises by rep and funnel", () => {
  const b = book();
  b.outbox[0]!.status = "sent"; b.outbox[0]!.sentAt = "2026-12-03T07:00:00Z"; // 23 h after the card
  const s = speedToLead(b);
  assert.equal(s.leads, 1); assert.equal(s.within24h, 1); assert.equal(s.pct5d, 100);
  const r = promisesByRep(b, NOW).find((x) => x.rep === "anil")!;
  assert.equal(r.total, 2); assert.equal(r.overdue, 1);
  assert.equal(funnel(b).attempting, 1);
  assert.equal(dueSoon(b, NOW).map((c) => c.id).join(), "cmt_002");
});

test("sync log keeps the last 500 events", () => {
  const b = book();
  for (let i = 0; i < 510; i++) recordSyncEvent(b, { integration: "sheets", ok: i % 2 === 0, detail: `n${i}` });
  assert.equal(b.syncLog!.length, 500);
  assert.equal(b.syncLog!.at(-1)!.detail, "n509");
});


test("duplicate promises are flagged across languages by kind, buyer and date, never by wording", async () => {
  const { possibleDuplicatePromises } = await import("../agent/lib/lifecycle.ts");
  const b = book();
  b.commitments.push({ id: "cmt_003", accountId: "acct_001", contactId: "ct_001", promisedBy: "neha", kind: "quote", what: "इम्पेलर कास्टिंग्स का कोट", due: "2026-12-11", dueWindow: null, dueRule: "", sourceSnippet: "", status: "open", createdAt: "2026-12-03T08:00:00Z" });
  b.commitments.push({ id: "cmt_004", accountId: "acct_001", contactId: "ct_001", promisedBy: "anil", kind: "quote", what: "quote for valves", due: "2026-12-30", dueWindow: null, dueRule: "", sourceSnippet: "", status: "open", createdAt: "2026-12-03T09:00:00Z" });
  const d = possibleDuplicatePromises(b);
  assert.equal(d["cmt_003"], "cmt_001"); // Hindi quote due 11 Dec ≈ English quote due 10 Dec
  assert.equal(d["cmt_004"], undefined);  // a quote due 20 days later is a different promise
  assert.equal(d["cmt_002"], undefined);  // a call is not a quote
});

test("a copy of an already-kept promise is flagged too", async () => {
  const { possibleDuplicatePromises } = await import("../agent/lib/lifecycle.ts");
  const b = book();
  b.commitments[0]!.status = "done";
  b.commitments.push({ id: "cmt_009", accountId: "acct_001", contactId: "ct_001", promisedBy: "anil", kind: "quote", what: "इम्पेलर का कोट", due: "2026-12-11", dueWindow: null, dueRule: "", sourceSnippet: "", status: "open", createdAt: "2026-12-03T08:00:00Z" });
  assert.equal(possibleDuplicatePromises(b)["cmt_009"], "cmt_001");
});
