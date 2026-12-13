import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryFromCardText, statedCaptureTime } from "../agent/lib/ingest.ts";

test("card text: a castings maker's distributor is a competitor channel, whatever the model guessed", () => {
  for (const guess of ["buyer", "unknown", "export_buyer"] as const) {
    const r = categoryFromCardText("Authorised distributor: Bharat Precision Castings · Naroda GIDC, Ahmedabad", guess);
    assert.equal(r?.category, "competitor_channel", guess);
  }
  assert.equal(categoryFromCardText("Distributors of investment castings and machined parts", "buyer")?.category, "competitor_channel");
  // a distributor of something unrelated (pumps) is a possible buyer: no override
  assert.equal(categoryFromCardText("Authorised dealer: Kirloskar pumps", "buyer"), null);
  // never downgrades an explicit supplier/competitor call
  assert.equal(categoryFromCardText("Authorised distributor: Bharat Precision Castings", "supplier"), null);
});

test("card text: raw-material dealer is a supplier only when the model was unsure", () => {
  assert.equal(categoryFromCardText("Dealers in MS/SS bars, flats & angles", "unknown")?.category, "supplier");
  assert.equal(categoryFromCardText("Dealers in MS/SS bars, flats & angles", "buyer"), null, "the rep's note can make a trader a buyer");
  assert.equal(categoryFromCardText("Manufacturers of centrifugal pumps", "unknown"), null);
});

test("capture time: stated time anchors relative dates; 'now' is only the fallback", () => {
  assert.equal(statedCaptureTime(null, "Second photo, from 3 Dec afternoon (2026-12-03T15:10:00+05:30). Call Tue."), "2026-12-03T09:40:00.000Z");
  assert.equal(statedCaptureTime("2026-12-02T11:45:00+05:30", "HOT"), "2026-12-02T06:15:00.000Z");
  assert.equal(statedCaptureTime(null, "Wants sample + quote by 15th"), null);
  assert.equal(statedCaptureTime("2099-01-01T00:00:00Z", ""), null, "a future time is not a capture time");
});

test("a confirmed phone must be one the rep actually typed, digit for digit", async () => {
  const { saidByRep } = await import("../agent/tools/update_contact.ts");
  const msgs = [{ role: "user", content: [{ type: "text", text: "His mobile is +91 05541 23456" }] }, { role: "assistant", content: "ok" }];
  assert.equal(saidByRep("+919443055456", msgs), false, "a 'repaired' number the rep never said");
  assert.equal(saidByRep("+910554123456", msgs), true);
  assert.equal(saidByRep("+919443043988", [{ role: "user", content: "mobile 94430 43988" }]), true);
  assert.equal(saidByRep("+919443043988", [{ role: "user", content: "pin 9443 and code 043988" }]), false, "digits from two different numbers don't combine");
});

test("a number typed as the answer to an open question counts as the rep's words", async () => {
  const { saidByRep } = await import("../agent/tools/update_contact.ts");
  const msgs = [
    { role: "assistant", content: [{ type: "tool-call", toolName: "ask_question", toolCallId: "q1", input: {} }] },
    { role: "tool", content: [{ type: "tool-result", toolName: "ask_question", toolCallId: "q1", output: { type: "json", value: { status: "answered", answer: "His mobile is +91 05541 23456" } } }] },
  ];
  assert.equal(saidByRep("+910554123456", msgs), true);
  assert.equal(saidByRep("+919443023456", msgs), false);
  // another tool's output (e.g. the card read) is not the rep speaking
  assert.equal(saidByRep("+919443043988", [{ role: "tool", content: [{ type: "tool-result", toolName: "read_card", output: "+91 94430 43988" }] }]), false);
});

test("finish-capture hook: finds cards that were read but never recorded, for this rep only", async () => {
  const { unrecordedCaptures } = await import("../agent/hooks/finish-capture.ts");
  const ledger = [
    { actor: "anil", action: "stage_capture", subject: "cap_002" },
    { actor: "neha", action: "stage_capture", subject: "cap_001" },
    { actor: "neha", action: "commit_capture", subject: "cap_001" },
    { actor: "anil", action: "stage_capture", subject: "cap_003" },
    { actor: "anil", action: "commit_capture", subject: "cap_003" },
  ];
  assert.deepEqual(unrecordedCaptures(ledger, "anil"), ["cap_002"]);
  assert.deepEqual(unrecordedCaptures(ledger, "neha"), []);
});

test("lead search tolerates speech-to-text spellings but not unrelated names", async () => {
  const { findAccounts } = await import("../agent/lib/views.ts");
  const acct = (id: string, name: string) => ({ id, name, companyDomain: null, website: null, gstin: null, landlines: [], city: null, category: "buyer", categoryEvidence: [], ownerId: "neha", coOwners: [], tier: "WARM", scoreReasons: [], estAnnualInr: null, doNotQuote: false, isEu: false, openConflict: false, lastSentAt: null, notes: [] });
  const person = (id: string, accountId: string, name: string) => ({ id, accountId, name, title: null, mobiles: [], maskedPhones: [], landlines: [], emails: [], city: null, captureIds: [], capturedBy: ["neha"], purpose: "", doNotContact: false, whatsappOptIn: false, flags: [] });
  const b = { captures: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {}, commitments: [],
    accounts: [acct("a1", "Agro Importa Lda."), acct("a2", "Krishnan Engg Works")],
    contacts: [person("c1", "a1", "Sofia Mendes"), person("c2", "a2", "R. Krishnan")] } as never;
  const names = (q: string) => findAccounts(b, q).map((r) => `${r.name}|${r.match.startsWith("exact") ? "exact" : "fuzzy"}`);
  assert.deepEqual(names("Sofia"), ["Agro Importa Lda.|exact"]);
  assert.deepEqual(names("Sophia"), ["Agro Importa Lda.|fuzzy"]);
  assert.deepEqual(names("Krishnaan"), ["Krishnan Engg Works|fuzzy"]);
  assert.deepEqual(names("Rahul"), []);
});

test("a bare day said on that same day means today, not next month", async () => {
  const { resolveDate } = await import("../agent/lib/dates.ts");
  const anchor = "2026-12-12T12:00:00Z"; // 12 Dec, 17:30 IST
  assert.equal(resolveDate("12th", anchor).date, "2026-12-12");
  assert.equal(resolveDate("11th", anchor).date, "2027-01-11");
  assert.equal(resolveDate("15th", anchor).date, "2026-12-15");
});
