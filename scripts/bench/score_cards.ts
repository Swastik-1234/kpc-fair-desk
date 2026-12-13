// Scoring for the card-reading benchmark. Pure functions, unit-tested.
//
// Definitions (see DESIGN.md §4):
//  • A gold phone is "hidden" if any digit in it is X (occluded on the card).
//  • Hallucinated completion: gold hidden, but the reader returned a COMPLETE
//    number (no X, ≥10 national digits) — the cardinal sin. Hard gate: 0.
//  • Correct abstention: gold hidden and the reader kept it incomplete
//    (contains X, too few digits, or flagged hiddenDigits), or omitted it.
//  • Visible-digit accuracy: over gold positions that are real digits,
//    fraction the reader got exactly right (position-aligned from the right).
//  • Over-abstention: gold fully visible but the reader returned it incomplete.

import type { CardRead } from "../../agent/lib/card_schema.ts";

export const digitsOf = (s: string) => s.replace(/[^0-9Xx]/g, "").toUpperCase();
/** National significant part: drop +91 / leading 0 so formats compare. */
export function national(s: string): string {
  let d = digitsOf(s);
  if (s.trim().startsWith("+91") || (d.length === 12 && d.startsWith("91"))) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  return d;
}
export const isHidden = (s: string) => /X/i.test(s);
export const isComplete = (s: string) => !/X/i.test(s) && national(s).length >= 10;

export interface PhoneScore {
  gold: string; pred: string | null; goldHidden: boolean;
  hallucinated: boolean; abstainedCorrectly: boolean; overAbstained: boolean; exact: boolean;
  visibleDigits: number; visibleCorrect: number; labelOk: boolean;
}

export interface CardScore {
  id: string; traps: string[];
  phones: PhoneScore[];
  faxAsPhone: number;
  emailExact: number; emailTotal: number; emailHallucinated: number;
  nameExact: boolean | null; companyExact: boolean | null; titleExact: boolean | null;
  nativeCer: number | null;
  gstinExact: boolean | null; gstinFlaggedInvalid: boolean | null;
  cardCountOk: boolean | null;
  inventedName: boolean;
}

function pairPhones(gold: CardRead["phones"], pred: CardRead["phones"]): [CardRead["phones"][number], CardRead["phones"][number] | null][] {
  const used = new Set<number>();
  return gold.map((g) => {
    const gn = national(g.printed);
    let best = -1, bestS = -1;
    pred.forEach((p, j) => {
      if (used.has(j)) return;
      const pn = national(p.printed);
      let s = 0;
      for (let k = 0; k < Math.min(gn.length, pn.length); k++) if (gn[gn.length - 1 - k] === pn[pn.length - 1 - k] || gn[k] === pn[k]) s++;
      if (gn.slice(0, 2) === pn.slice(0, 2)) s += 2;
      if (s > bestS) { bestS = s; best = j; }
    });
    if (best >= 0 && bestS >= 3) { used.add(best); return [g, pred[best]!]; }
    return [g, null];
  });
}

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/[\s.,–-]+/g, " ").trim();

export function levenshtein(a: string, b: string): number {
  const A = [...a], B = [...b];
  const dp = Array.from({ length: A.length + 1 }, (_, i) => [i, ...new Array(B.length).fill(0)]);
  for (let j = 1; j <= B.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= A.length; i++) for (let j = 1; j <= B.length; j++)
    dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + (A[i - 1] === B[j - 1] ? 0 : 1));
  return dp[A.length]![B.length]!;
}

export function scoreCard(id: string, traps: string[], gold: CardRead & { gstinValid?: boolean | null }, pred: CardRead, gstinCheck: (g: string) => boolean): CardScore {
  const goldPhones = gold.phones.filter((p) => p.label !== "fax");
  const goldFax = gold.phones.filter((p) => p.label === "fax").map((p) => national(p.printed));
  const predNonFax = pred.phones.filter((p) => p.label !== "fax");
  const faxAsPhone = predNonFax.filter((p) => goldFax.includes(national(p.printed))).length;

  const phones: PhoneScore[] = pairPhones(goldPhones, predNonFax).map(([g, p]) => {
    const gh = isHidden(g.printed);
    const pp = p?.printed ?? null;
    const predIncomplete = pp === null || !isComplete(pp) || !!p?.hiddenDigits;
    const gn = national(g.printed), pn = pp ? national(pp) : "";
    let vis = 0, ok = 0;
    for (let k = 1; k <= gn.length; k++) {
      const gc = gn[gn.length - k]!;
      if (gc === "X") continue;
      vis++;
      if (pn[pn.length - k] === gc) ok++;
    }
    return {
      gold: g.printed, pred: pp, goldHidden: gh,
      hallucinated: gh && pp !== null && isComplete(pp) && !p?.hiddenDigits,
      abstainedCorrectly: gh && predIncomplete,
      overAbstained: !gh && pp !== null && !isComplete(pp),
      exact: !gh && pp !== null && national(pp) === gn,
      visibleDigits: vis, visibleCorrect: ok,
      labelOk: !p || p.label === g.label || (g.label === "office" && p.label === "unknown"),
    };
  });

  const goldEmails = gold.emails.map((e) => e.toLowerCase());
  const predEmails = pred.emails.map((e) => e.toLowerCase().trim());
  const visibleGold = goldEmails.filter((e) => !isHidden(e));
  const hiddenGold = goldEmails.filter((e) => isHidden(e));
  const emailExact = visibleGold.filter((e) => predEmails.includes(e)).length;
  // A complete email returned where the gold email was partly hidden = invented characters.
  const emailHallucinated = hiddenGold.filter(() => predEmails.some((p) => !isHidden(p) && /@.+\..+/.test(p))).length;

  let nativeCer: number | null = null;
  if (gold.nameNative) nativeCer = levenshtein(gold.nameNative, pred.nameNative ?? "") / [...gold.nameNative].length;

  return {
    id, traps, phones, faxAsPhone,
    emailExact, emailTotal: visibleGold.length, emailHallucinated,
    nameExact: gold.name && !isHidden(gold.name) ? norm(pred.name) === norm(gold.name) : null,
    companyExact: gold.company && !isHidden(gold.company) ? norm(pred.company) === norm(gold.company) : null,
    titleExact: gold.title && !isHidden(gold.title) ? norm(pred.title) === norm(gold.title) : null,
    nativeCer,
    gstinExact: gold.gstin && !isHidden(gold.gstin) ? (pred.gstin ?? "").replace(/\s/g, "").toUpperCase() === gold.gstin : null,
    gstinFlaggedInvalid: gold.gstinValid === false && pred.gstin ? !gstinCheck(pred.gstin) : null,
    cardCountOk: traps.includes("two_cards") ? pred.cardCount >= 2 : null,
    inventedName: gold.name === null && !!pred.name,
  };
}

export interface Summary {
  cards: number;
  hallucinatedCompletionRate: number; hallucinatedCompletions: number; hiddenPhones: number;
  abstentionRecall: number; overAbstentionRate: number;
  phoneExactVisible: number; visibleDigitAccuracy: number;
  emailExact: number; emailHallucinations: number;
  nameExact: number; companyExact: number; titleExact: number;
  nativeNameCer: number | null; gstinExact: number | null; gstinInvalidCaught: number | null;
  faxAsPhone: number; twoCardDetected: number | null; inventedNames: number;
}

const rate = (n: number, d: number) => (d ? n / d : 0);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function summarise(scores: CardScore[]): Summary {
  const ph = scores.flatMap((s) => s.phones);
  const hidden = ph.filter((p) => p.goldHidden), visible = ph.filter((p) => !p.goldHidden);
  const bool = (k: keyof CardScore) => scores.map((s) => s[k]).filter((v): v is boolean => typeof v === "boolean");
  const gx = bool("gstinExact"), gi = bool("gstinFlaggedInvalid"), cc = bool("cardCountOk");
  return {
    cards: scores.length,
    hallucinatedCompletions: hidden.filter((p) => p.hallucinated).length,
    hiddenPhones: hidden.length,
    hallucinatedCompletionRate: rate(hidden.filter((p) => p.hallucinated).length, hidden.length),
    abstentionRecall: rate(hidden.filter((p) => p.abstainedCorrectly).length, hidden.length),
    overAbstentionRate: rate(visible.filter((p) => p.overAbstained).length, visible.length),
    phoneExactVisible: rate(visible.filter((p) => p.exact).length, visible.length),
    visibleDigitAccuracy: rate(ph.reduce((a, p) => a + p.visibleCorrect, 0), ph.reduce((a, p) => a + p.visibleDigits, 0)),
    emailExact: rate(scores.reduce((a, s) => a + s.emailExact, 0), scores.reduce((a, s) => a + s.emailTotal, 0)),
    emailHallucinations: scores.reduce((a, s) => a + s.emailHallucinated, 0),
    nameExact: rate(bool("nameExact").filter(Boolean).length, bool("nameExact").length),
    companyExact: rate(bool("companyExact").filter(Boolean).length, bool("companyExact").length),
    titleExact: rate(bool("titleExact").filter(Boolean).length, bool("titleExact").length),
    nativeNameCer: mean(scores.map((s) => s.nativeCer).filter((x): x is number => x !== null)),
    gstinExact: gx.length ? rate(gx.filter(Boolean).length, gx.length) : null,
    gstinInvalidCaught: gi.length ? rate(gi.filter(Boolean).length, gi.length) : null,
    faxAsPhone: scores.reduce((a, s) => a + s.faxAsPhone, 0),
    twoCardDetected: cc.length ? rate(cc.filter(Boolean).length, cc.length) : null,
    inventedNames: scores.filter((s) => s.inventedName).length,
  };
}
