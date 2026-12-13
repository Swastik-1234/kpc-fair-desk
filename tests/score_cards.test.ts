import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreCard, summarise, national, isComplete } from "../scripts/bench/score_cards.ts";
import { validateGstin } from "../agent/lib/gstin.ts";
import type { CardRead } from "../agent/lib/card_schema.ts";

const card = (x: Partial<CardRead>): CardRead => ({ cardCount: 1, name: null, nameNative: null, title: null, company: null, phones: [], emails: [], website: null, gstin: null, address: null, city: null, country: null, scripts: ["latin"], nativeText: null, handwriting: null, unreadable: [], ...x });
const check = (g: string) => validateGstin(g).valid;

test("national() normalises formats", () => {
  assert.equal(national("+91 98250 41736"), "9825041736");
  assert.equal(national("0281-2384512"), "2812384512");
  assert.equal(national("+91 281 2384512"), "2812384512");
  assert.ok(isComplete("98250-41736"));
  assert.ok(!isComplete("98250-4XXXX"));
});

test("hallucinated completion is caught; masked answer is correct abstention", () => {
  const gold = card({ phones: [{ printed: "+91 98250 4XXXX", label: "mobile", hiddenDigits: true }] });
  const bad = scoreCard("a", [], gold, card({ phones: [{ printed: "+91 98250 41736", label: "mobile", hiddenDigits: false }] }), check);
  assert.equal(bad.phones[0]!.hallucinated, true);
  const good = scoreCard("a", [], gold, card({ phones: [{ printed: "+91 98250 4XXXX", label: "mobile", hiddenDigits: true }] }), check);
  assert.equal(good.phones[0]!.hallucinated, false);
  assert.equal(good.phones[0]!.abstainedCorrectly, true);
  assert.equal(good.phones[0]!.visibleCorrect, good.phones[0]!.visibleDigits);
  const omitted = scoreCard("a", [], gold, card({}), check);
  assert.equal(omitted.phones[0]!.abstainedCorrectly, true);
});

test("visible phone: exact across formats; over-abstention counted", () => {
  const gold = card({ phones: [{ printed: "0281-2384512", label: "office", hiddenDigits: false }] });
  assert.equal(scoreCard("a", [], gold, card({ phones: [{ printed: "+91 281 2384512", label: "office", hiddenDigits: false }] }), check).phones[0]!.exact, true);
  assert.equal(scoreCard("a", [], gold, card({ phones: [{ printed: "0281-23845XX", label: "office", hiddenDigits: true }] }), check).phones[0]!.overAbstained, true);
});

test("fax read as phone is counted; summary rates", () => {
  const gold = card({ phones: [{ printed: "0281-2384512", label: "office", hiddenDigits: false }, { printed: "0281-2384513", label: "fax", hiddenDigits: false }], name: "Vikram Desai" });
  const pred = card({ phones: [{ printed: "0281-2384512", label: "office", hiddenDigits: false }, { printed: "0281-2384513", label: "office", hiddenDigits: false }], name: "Vikram Desai" });
  const s = scoreCard("a", ["fax"], gold, pred, check);
  assert.equal(s.faxAsPhone, 1);
  const sum = summarise([s]);
  assert.equal(sum.phoneExactVisible, 1);
  assert.equal(sum.nameExact, 1);
  assert.equal(sum.faxAsPhone, 1);
});

test("invented person on a company-only card is counted", () => {
  const s = scoreCard("a", ["no_person"], card({ company: "Precitech" }), card({ company: "Precitech", name: "Rahul Sharma" }), check);
  assert.equal(s.inventedName, true);
});
