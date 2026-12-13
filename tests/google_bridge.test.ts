import { test } from "node:test";
import assert from "node:assert/strict";
import { fmtIn, ics, localSlots, sheetRows, bridgeConfigured } from "../agent/lib/google_bridge.ts";
import type { Book } from "../agent/lib/store.ts";

test("local slots: IST working hours, no Sunday, no lunch, 2 h notice", () => {
  // Sat 12 Dec 2026, 16:00 IST → first slot must be ≥ 18:00 IST, so none on Saturday; Sunday skipped; Monday 10:00.
  const s = localSlots("2026-12-12T10:30:00Z", 3, 30, 20);
  assert.ok(s.length > 0);
  const ist = s.map((x) => fmtIn(x.start, "Asia/Kolkata"));
  assert.match(ist[0]!, /Mon 14 Dec, 10:00/);
  assert.ok(!ist.some((t) => /Sun/.test(t)));
  assert.ok(!ist.some((t) => /, 13:(00|30)/.test(t)), "no lunch-hour slots");
  assert.ok(s.every((x) => Date.parse(x.end) - Date.parse(x.start) === 30 * 60_000));
});

test("slot shown in the buyer's time zone", () => {
  assert.match(fmtIn("2026-12-15T09:00:00Z", "Europe/Lisbon"), /Tue 15 Dec, 09:00/);
  assert.match(fmtIn("2026-12-15T09:00:00Z", "Asia/Kolkata"), /14:30/);
});

test("sheet mirror keeps masked phones masked and never completes them", () => {
  const b = { captures: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {},
    accounts: [{ id: "acct_1", name: "Krishnan Engg Works", companyDomain: null, website: null, gstin: null, landlines: [], city: "Coimbatore", category: "buyer", categoryEvidence: [], ownerId: "deepak", coOwners: [], tier: "COLD", scoreReasons: [], estAnnualInr: null, doNotQuote: false, isEu: false, openConflict: false, lastSentAt: null, notes: [] }],
    contacts: [{ id: "ct_1", accountId: "acct_1", name: "R. Krishnan", title: null, mobiles: [], maskedPhones: ["+91 94430 XXXXX"], landlines: [], emails: ["r.krishnan@example.com"], city: null, captureIds: [], capturedBy: ["deepak"], purpose: "", doNotContact: false, whatsappOptIn: false, flags: [] }],
    commitments: [{ id: "c1", accountId: "acct_1", contactId: "ct_1", promisedBy: "deepak", kind: "call", what: "call", due: "2026-12-08", dueWindow: null, dueRule: "Tue", sourceSnippet: "call Tue", status: "open", createdAt: "" }],
  } as unknown as Book;
  const { leads, promises } = sheetRows(b);
  assert.equal(leads.length, 2);
  const row = leads[1]!;
  assert.equal(row[7], "");                    // no mobile
  assert.equal(row[8], "+91 94430 XXXXX");      // masked stays masked
  assert.match(row[2]!, /^Deepak/);
  assert.equal(promises[1]![0], "2026-12-08");
});

test("ics is valid-looking and escapes text", () => {
  const f = ics({ uid: "u1@x", title: "Call: A, B; C", start: "2026-12-15T09:00:00.000Z", end: "2026-12-15T09:30:00.000Z", description: "line1\nline2", attendees: ["a@example.com"] });
  assert.match(f, /DTSTART:20261215T090000Z/);
  assert.ok(f.includes(String.raw`SUMMARY:Call: A\, B\; C`));
  assert.ok(f.includes(String.raw`DESCRIPTION:line1\nline2`));
  assert.match(f, /ATTENDEE;RSVP=TRUE:mailto:a@example.com/);
});

test("bridge is off without both env vars", () => {
  const u = process.env.GOOGLE_BRIDGE_URL, s = process.env.GOOGLE_BRIDGE_SECRET;
  delete process.env.GOOGLE_BRIDGE_URL; delete process.env.GOOGLE_BRIDGE_SECRET;
  assert.equal(bridgeConfigured(), false);
  if (u) process.env.GOOGLE_BRIDGE_URL = u; if (s) process.env.GOOGLE_BRIDGE_SECRET = s;
});

test("digest: a slipped promise reaches the account's new owner and the sales head", async () => {
  const { digest } = await import("../agent/lib/views.ts");
  const acct = { id: "acct_1", name: "Sahyadri Pumps", companyDomain: null, website: null, gstin: null, landlines: [], city: null, category: "buyer", categoryEvidence: [], ownerId: "deepak", coOwners: ["anil"], tier: "HOT", scoreReasons: [], estAnnualInr: null, doNotQuote: false, isEu: false, openConflict: false, lastSentAt: null, notes: [] };
  const b = { captures: [], contacts: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {}, accounts: [acct],
    commitments: [{ id: "c1", accountId: "acct_1", contactId: null, promisedBy: "anil", kind: "call", what: "call Vikram", due: "2026-12-08", dueWindow: null, dueRule: "Tue", sourceSnippet: "Call Tue", status: "open", createdAt: "" }] } as unknown as Book;
  const now = "2026-12-12T04:00:00Z";
  assert.equal(digest(b, "anil", now).overdue.length, 1, "the rep who promised it");
  assert.equal(digest(b, "deepak", now).overdue.length, 1, "the account's owner now");
  assert.equal(digest(b, "neha", now).overdue.length, 1, "escalated to the sales head");
  assert.equal(digest(b, "ravi", now).overdue.length, 0, "nobody else");
});
