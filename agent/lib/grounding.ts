// Draft grounding + approved-claims guard.
// Know-how from the author's IndiaMART voice agent (claims.py: "the only benefits
// the agent may state", and quotes verified against the transcript), rewritten
// for drafts: every booth fact a draft relies on must appear in that account's
// cards/notes, and every number-with-a-unit about US must come from company facts.

import type { Book } from "./store.ts";
import { SELLER } from "./facts.ts";

const STOP = new Set(["the", "a", "an", "and", "or", "of", "for", "to", "in", "on", "at", "by", "with", "we", "he", "she", "they", "his", "her", "is", "was", "be", "our", "your", "wants", "want", "asked", "about", "needs", "need"]);
const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

/** Everything we actually know about an account: card fields + rep notes (+ transcripts, which are stored as notes). */
export function accountEvidence(b: Book, accountId: string): string {
  return b.captures.filter((c) => c.accountId === accountId).flatMap((c) => [c.note ?? "", ...Object.values(c.fields).map((f) => f.value ?? "")]).join(" \n ");
}

/** A fact is grounded if most of its content words occur in the evidence. */
export function verifyFacts(facts: string[], evidence: string): { grounded: string[]; ungrounded: string[] } {
  const ev = new Set(words(evidence));
  const grounded: string[] = [], ungrounded: string[] = [];
  for (const f of facts) {
    const w = words(f);
    if (!w.length) { ungrounded.push(f); continue; }
    const hit = w.filter((x) => ev.has(x) || [...ev].some((e) => e.length > 3 && (e.startsWith(x) || x.startsWith(e)))).length;
    (hit / w.length >= 0.5 ? grounded : ungrounded).push(f);
  }
  return { grounded, ungrounded };
}

// Numbers WE may state about ourselves (from company facts). Anything else with these units is an unapproved claim.
const ALLOWED: Record<string, number[]> = {
  day: [...SELLER.leadTimes.sampleDays],
  week: [...SELLER.leadTimes.productionWeeks],
  tonne: [SELLER.capacity.investmentCastingTonnesPerMonth],
  kg: [SELLER.capacity.maxCastingWeightKg, SELLER.capacity.minCastingWeightKg],
  machine: [SELLER.capacity.cncMachiningCentres],
};
const CLAIM = /(\d+(?:\.\d+)?)\s*(?:-|–|to)?\s*(\d+(?:\.\d+)?)?\s*(days?|working days|weeks?|tonnes?|tons?|t\b|kgs?|kilograms?|%|percent|machining centres|machines|cnc machines)/gi;

/** Sentences that state a lead time, capacity, weight, % or machine count not backed by company facts. */
export function unapprovedClaims(text: string, buyerNumbers: number[] = []): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(CLAIM)) {
    const unit = m[3]!.toLowerCase();
    const key = /day/.test(unit) ? "day" : /week/.test(unit) ? "week" : /ton|^t$/.test(unit) ? "tonne" : /kg|kilo/.test(unit) ? "kg" : /machin/.test(unit) ? "machine" : "pct";
    const nums = [Number(m[1]), m[2] ? Number(m[2]) : null].filter((x): x is number => x !== null);
    if (nums.every((n) => buyerNumbers.includes(n))) continue; // echoing the buyer's own numbers is fine
    if (key === "pct" || !nums.every((n) => (ALLOWED[key] ?? []).includes(n))) out.push(m[0]);
  }
  return out;
}
