// Drift tests: what the skills TELL the agent to write must pass what the code ENFORCES.
// (A live run found the export-buyer opt-out line being rejected by the send policy.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateSend, hasOptOut } from "../agent/lib/policy.ts";
import { unapprovedClaims } from "../agent/lib/grounding.ts";

test("export-buyer's prescribed opt-out line passes the EU send check", () => {
  const md = readFileSync("agent/skills/export-buyer/references/eu-email-rules.md", "utf8");
  const line = md.split("\n").find((l) => l.trim().startsWith(">"))!.replace(/^\s*>\s*/, "");
  assert.ok(hasOptOut(line), line);
  const pol = evaluateSend({ accountId: "a", contactId: "c", channel: "email", to: "s@x.example.pt", body: `Dear Ms. Mendes,\n…\n${line}`, groundedFacts: ["wants ISO cert"] },
    { ownerId: "neha", coOwners: [], category: "export_buyer", tier: "WARM", doNotQuote: false, doNotContact: false, openConflict: false, isEu: true, lastSentAt: null, whatsappOptIn: false, contactVerifiedChannels: ["email"] }, "2026-12-07T06:00:00Z");
  assert.ok(!pol.blocks.some((b) => b.startsWith("EU contact")), pol.blocks.join(" | "));
});

test("every lead time / capacity stated in company-facts passes the claims guard", async () => {
  const { SELLER } = await import("../agent/lib/facts.ts");
  const text = `Samples in ${SELLER.leadTimes.sampleDays[0]}–${SELLER.leadTimes.sampleDays[1]} days, production in ${SELLER.leadTimes.productionWeeks[0]}–${SELLER.leadTimes.productionWeeks[1]} weeks, about ${SELLER.capacity.investmentCastingTonnesPerMonth} tonnes a month, parts up to ${SELLER.capacity.maxCastingWeightKg} kg, ${SELLER.capacity.cncMachiningCentres} machining centres.`;
  assert.deepEqual(unapprovedClaims(text), []);
});
