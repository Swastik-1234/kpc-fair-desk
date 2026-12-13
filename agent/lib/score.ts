// Explainable lead scoring. No historical won/lost data exists for this fair,
// so an ML scorer would be fake precision. Instead: transparent points, each
// with a reason, plus an estimated annual value shown as a RANGE with the
// working. (Roadmap: once outcomes exist, fit logistic regression with these
// features; the points become the prior.)

import { CAPABILITY_KEYWORDS, SELLER } from "./facts.ts";

export type Category = "buyer" | "export_buyer" | "supplier" | "competitor" | "competitor_channel" | "service_provider" | "unknown";
export type Tier = "HOT" | "WARM" | "COLD" | "NOT_A_LEAD";

export interface LeadSignals {
  category: Category;
  productAsks: string[];            // free text from note/card ("impeller castings", "machined shafts")
  monthlyQty?: number | null;       // pieces per month, if stated
  unitWeightKg?: number | null;     // if stated
  hasDatedAsk: boolean;             // sample/quote/visit with a resolved date
  title?: string | null;
  interestWords?: string[];         // "v. interested", "urgent", "trial order"
  isExport?: boolean;
  repTemperature?: "hot" | "warm" | "cold" | null; // what the rep wrote, if anything
  contactable: boolean;             // at least one verified channel
}

export interface Score {
  tier: Tier;
  points: number;
  reasons: string[];
  matchedProducts: string[];
  estAnnualValueInr: { low: number; high: number; working: string } | null;
}

const SENIOR = /\b(owner|proprietor|director|md|ceo|cto|coo|founder|partner|president|vp|vice president|gm|general manager|head|chief|purchase manager|procurement manager|sourcing manager|buyer|category manager|plant head)\b/i;
const JUNIOR = /\b(intern|trainee|student|executive trainee)\b/i;

export function matchProducts(asks: string[]): string[] {
  const text = asks.join(" ").toLowerCase();
  return Object.entries(CAPABILITY_KEYWORDS).filter(([, kws]) => kws.some((k) => text.includes(k))).map(([key]) => key);
}

export function estimateAnnualValue(products: string[], monthlyQty?: number | null, unitWeightKg?: number | null): Score["estAnnualValueInr"] {
  if (!monthlyQty || monthlyQty <= 0 || products.length === 0) return null;
  const p = SELLER.products.find((x) => x.key === products[0]);
  if (!p) return null;
  let lowUnit: number, highUnit: number, unitWorking: string;
  if ("priceInrPerKg" in p && p.priceInrPerKg) {
    // One weight, stated: the buyer's if given, else a typical part weight (geometric mean of the
    // typical range). Spanning the whole weight range gave useless 25x ranges.
    const typical = p.typicalKg ? Math.round(Math.sqrt(p.typicalKg[0] * p.typicalKg[1]) * 10) / 10 : 1;
    const kg = unitWeightKg ?? typical;
    lowUnit = p.priceInrPerKg[0] * kg;
    highUnit = p.priceInrPerKg[1] * kg;
    unitWorking = `₹${p.priceInrPerKg[0]}–${p.priceInrPerKg[1]}/kg × ${kg} kg${unitWeightKg ? "" : " (weight not stated: assumed typical; ask for the drawing)"}`;
  } else if ("priceInrPerPiece" in p && p.priceInrPerPiece) {
    [lowUnit, highUnit] = p.priceInrPerPiece;
    unitWorking = `₹${lowUnit}–${highUnit}/piece`;
  } else return null;
  const low = Math.round(lowUnit * monthlyQty * 12);
  const high = Math.round(highUnit * monthlyQty * 12);
  return { low, high, working: `${p.label}: ${unitWorking} × ${monthlyQty.toLocaleString("en-IN")}/month × 12. Our list-price band, not a quote.` };
}

export function scoreLead(s: LeadSignals): Score {
  const reasons: string[] = [];
  let points = 0;
  if (s.category === "supplier") return { tier: "NOT_A_LEAD", points: 0, reasons: ["supplier wanting to sell to us → purchase team list"], matchedProducts: [], estAnnualValueInr: null };
  if (s.category === "competitor" || s.category === "competitor_channel") return { tier: "NOT_A_LEAD", points: 0, reasons: ["competitor or competitor's channel → do-not-quote, intel note"], matchedProducts: [], estAnnualValueInr: null };
  if (s.category === "service_provider") return { tier: "NOT_A_LEAD", points: 0, reasons: ["service provider (logistics/software/consultant) → not a sales lead"], matchedProducts: [], estAnnualValueInr: null };

  const products = matchProducts(s.productAsks);
  if (products.length) { points += 25; reasons.push(`+25 asks for what we make: ${products.join(", ")}`); }
  else if (s.productAsks.length) { reasons.push(`+0 product ask not matched to our capabilities (${s.productAsks.join(", ")})`); }

  if (s.monthlyQty && s.monthlyQty > 0) {
    const q = s.monthlyQty >= 1000 ? 25 : s.monthlyQty >= 200 ? 15 : 8;
    points += q; reasons.push(`+${q} recurring volume (${s.monthlyQty.toLocaleString("en-IN")}/month)`);
  }
  if (s.hasDatedAsk) { points += 20; reasons.push("+20 dated ask (sample/quote/visit with a date)"); }
  if (s.title && SENIOR.test(s.title)) { points += 10; reasons.push(`+10 decision-maker title (${s.title})`); }
  if (s.title && JUNIOR.test(s.title)) { points -= 10; reasons.push(`-10 junior title (${s.title})`); }
  if (s.isExport || s.category === "export_buyer") { points += 10; reasons.push("+10 export buyer (higher margin, longer cycle)"); }
  if (s.repTemperature === "hot" || (s.interestWords ?? []).some((w) => /interested|urgent|trial|immediate|asap/i.test(w))) {
    points += 10; reasons.push(`+10 rep marked strong interest (${(s.interestWords ?? [s.repTemperature]).join(", ")})`);
  }
  if (!s.contactable) { points -= 15; reasons.push("-15 no verified way to reach them yet"); }
  if (s.category === "unknown") { points -= 10; reasons.push("-10 category not established (buyer? competitor?)"); }

  const tier: Tier = points >= 60 ? "HOT" : points >= 30 ? "WARM" : "COLD";
  return { tier, points, reasons, matchedProducts: products, estAnnualValueInr: estimateAnnualValue(products, s.monthlyQty) };
}

export function formatInr(n: number): string {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}
