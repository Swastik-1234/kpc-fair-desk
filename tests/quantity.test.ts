import { test } from "node:test";
import assert from "node:assert/strict";
import { extractQuantities, groundQuantity, monthlyQuantityIn } from "../agent/lib/quantity.ts";

test("brief note: approx 2,000/month", () => {
  assert.equal(monthlyQuantityIn("Needs impeller castings, approx 2,000/month. Wants sample + quote by 15th. HOT."), 2000);
});
test("Hinglish and Devanagari numbers", () => {
  const v = (s: string) => extractQuantities(s).map((q) => q.value);
  assert.deepEqual(v("dhai hazaar kilo"), [2500]);
  assert.deepEqual(v("do hazaar piece har mahine"), [2000]);
  assert.equal(extractQuantities("do hazaar piece har mahine")[0]!.perMonth, true);
  assert.deepEqual(v("डेढ़ लाख"), [150000]);
  assert.deepEqual(v("sava sau pcs"), [125]);
  assert.deepEqual(v("२००० नग"), [2000]);
  assert.deepEqual(v("2k pcs pm"), [2000]);
  assert.equal(extractQuantities("2k pcs pm")[0]!.perMonth, true);
  assert.deepEqual(v("35, 35. thirty"), [35, 35, 30]); // three mentions, not 100
});
test("Sarvam Devanagari voice transcript: 2000 पीस हर महीने is monthly", () => {
  assert.equal(monthlyQuantityIn("उनको इंपेलर कैस्टिंग्स चाहिए, लगभग 2000 पीस हर महीने, 15 तारीख तक सैंपल"), 2000);
});
test("grounding: a quantity the note never mentions is rejected", () => {
  assert.ok(groundQuantity("approx 2,000/month", 2000));
  assert.equal(groundQuantity("v. interested!!", 500), null);
  assert.equal(groundQuantity("sample by 15th", 15, { perMonthOnly: true }), null); // a date is not a monthly volume
});
