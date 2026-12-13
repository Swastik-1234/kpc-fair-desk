// Entity resolution: is this capture a person/company we already have?
//
// Design (see DESIGN.md §ER):
//  * Two levels: PERSON (contact) and COMPANY (account). A mobile number or a
//    personal email identifies a person. A landline, a role address (sales@),
//    a company web domain or a GSTIN identifies only a company. A free-mail
//    domain identifies neither.
//  * Auto-merge ONLY on a hard key that is not contradicted. Everything fuzzy
//    becomes a PROPOSAL with evidence, decided by a human. A false merge
//    (two buyers' histories fused, one gets the other's quote) costs far more
//    than a missed merge (one extra review question).
//  * Fuzzy scoring is Fellegi–Sunter: log-likelihood weights per field
//    agreement level, m/u probabilities fitted by EM (see fitFellegiSunter) on
//    unlabelled pairs, threshold chosen from a cost ratio, not by eye.

import { compareNames, companySimilarity, consistentUnderMask, type NameAgreement } from "./names.ts";
// EM-fitted Fellegi–Sunter parameters (scripts/bench/fit_fs.ts, fitted on the TRAIN split only), if present.
import fitted from "./fs_params.json" with { type: "json" };

export interface ERRecord {
  id: string;
  name?: string | null;
  company?: string | null;
  title?: string | null;
  mobiles: string[];      // E.164, complete only
  landlines: string[];    // E.164
  emails: string[];       // lowercase
  personalEmails?: string[]; // non-role, non-free? (free-mail personal emails ARE person keys)
  companyDomain?: string | null;
  gstin?: string | null;
  city?: string | null;
  capturedBy?: string;
}

export type Decision =
  | { action: "merge"; targetId: string; level: "person"; key: string; evidence: string[]; flags: string[] }
  | { action: "propose"; targetId: string; level: "person" | "company"; score: number; evidence: string[]; against: string[] }
  | { action: "new"; evidence: string[] };

export interface AccountLink { action: "same_account" | "propose_account" | "new_account"; targetId?: string; key?: string; evidence: string[] }

const ROLE = /^(info|sales|contact|enquiry|enquiries|inquiry|admin|office|export|exports|purchase|accounts|marketing|support|hello|mail)@/;

export function personEmails(r: ERRecord): string[] {
  return r.emails.filter((e) => !ROLE.test(e));
}

// ---- Fellegi–Sunter ----------------------------------------------------------

export type Field = "name" | "company" | "city" | "title";
export type Level = string;

/** m = P(level | match), u = P(level | non-match). Priors before EM. */
export type FSParams = Record<Field, Record<Level, { m: number; u: number }>>;

export const DEFAULT_FS: FSParams = {
  name: {
    exact: { m: 0.70, u: 0.002 }, initials: { m: 0.15, u: 0.004 }, fuzzy: { m: 0.10, u: 0.01 },
    conflict: { m: 0.01, u: 0.03 }, different: { m: 0.02, u: 0.95 }, missing: { m: 0.02, u: 0.004 },
  },
  company: {
    exact: { m: 0.75, u: 0.01 }, close: { m: 0.12, u: 0.02 }, different: { m: 0.08, u: 0.96 }, missing: { m: 0.05, u: 0.01 },
  },
  city: {
    same: { m: 0.85, u: 0.15 }, different: { m: 0.10, u: 0.80 }, missing: { m: 0.05, u: 0.05 },
  },
  title: {
    same: { m: 0.6, u: 0.05 }, different: { m: 0.3, u: 0.9 }, missing: { m: 0.1, u: 0.05 },
  },
};

export function levels(a: ERRecord, b: ERRecord): Record<Field, Level> {
  const n: NameAgreement = compareNames(a.name, b.name);
  const cs = companySimilarity(a.company, b.company);
  const company = !a.company || !b.company ? "missing" : cs >= 0.97 ? "exact" : cs >= 0.8 ? "close" : "different";
  const city = !a.city || !b.city ? "missing" : a.city.toLowerCase().trim() === b.city.toLowerCase().trim() ? "same" : "different";
  const title = !a.title || !b.title ? "missing" : a.title.toLowerCase().trim() === b.title.toLowerCase().trim() ? "same" : "different";
  return { name: n, company, city, title };
}

export function fsWeight(lv: Record<Field, Level>, p: FSParams = DEFAULT_FS): { weight: number; parts: Record<Field, number> } {
  const parts = {} as Record<Field, number>;
  let weight = 0;
  for (const f of Object.keys(lv) as Field[]) {
    const e = p[f][lv[f]] ?? { m: 0.5, u: 0.5 };
    parts[f] = Math.log2(e.m / e.u);
    weight += parts[f];
  }
  return { weight, parts };
}

/** Posterior match probability from a FS weight and prior match rate λ. */
export function matchProbability(weight: number, lambda = 0.01): number {
  const priorOdds = lambda / (1 - lambda);
  const odds = priorOdds * 2 ** weight;
  return odds / (1 + odds);
}

/**
 * EM over comparison vectors (unsupervised; no labels needed). Standard FS
 * estimation with conditional independence. Returns fitted params and λ.
 */
export function fitFellegiSunter(vectors: Record<Field, Level>[], init: FSParams = DEFAULT_FS, iters = 50): { params: FSParams; lambda: number } {
  let params: FSParams = JSON.parse(JSON.stringify(init));
  let lambda = 0.05;
  const fields = Object.keys(init) as Field[];
  for (let it = 0; it < iters; it++) {
    // E-step
    const g = vectors.map((v) => {
      let pm = lambda, pu = 1 - lambda;
      for (const f of fields) {
        const e = params[f][v[f]] ?? { m: 1e-3, u: 1e-3 };
        pm *= e.m; pu *= e.u;
      }
      return pm / (pm + pu);
    });
    // M-step
    const sumG = g.reduce((s, x) => s + x, 0);
    lambda = Math.min(0.5, Math.max(1e-4, sumG / vectors.length));
    const next = JSON.parse(JSON.stringify(params)) as FSParams;
    for (const f of fields) {
      for (const lv of Object.keys(next[f])) {
        let mNum = 0, uNum = 0;
        vectors.forEach((v, i) => { if (v[f] === lv) { mNum += g[i]!; uNum += 1 - g[i]!; } });
        next[f][lv] = {
          m: Math.max(1e-4, (mNum + 0.5) / (sumG + 0.5 * Object.keys(next[f]).length)),
          u: Math.max(1e-4, (uNum + 0.5) / (vectors.length - sumG + 0.5 * Object.keys(next[f]).length)),
        };
      }
    }
    params = next;
  }
  return { params, lambda };
}

/**
 * Bayes-optimal review threshold for a cost ratio. With costs
 * C_fm (false merge) and C_mm (missed merge), auto-linking is worth it only
 * when P(match) > C_fm / (C_fm + C_mm). We never auto-link on fuzzy evidence
 * anyway; this threshold decides when to ASK a human vs silently keep apart.
 */
export function reviewThreshold(costReview = 1, costMissedMerge = 5): number {
  // Ask when expected loss of not asking (p * C_mm) exceeds the cost of asking.
  return costReview / costMissedMerge;
}

// ---- Decision ----------------------------------------------------------------

export interface ResolveOptions { params?: FSParams; lambda?: number; askAbove?: number }

const FITTED = fitted as { params?: FSParams; lambda?: number; fittedOn?: string };
export const ACTIVE_FS: { params: FSParams; lambda: number; source: string } = FITTED.params
  ? { params: FITTED.params, lambda: FITTED.lambda ?? 0.01, source: `EM on ${FITTED.fittedOn}` }
  : { params: DEFAULT_FS, lambda: 0.01, source: "hand-set priors" };

export function resolvePerson(incoming: ERRecord, existing: ERRecord[], opts: ResolveOptions = {}): Decision {
  const askAbove = opts.askAbove ?? reviewThreshold();
  let bestProposal: Extract<Decision, { action: "propose" }> | null = null;

  for (const ex of existing) {
    if (ex.id === incoming.id) continue;
    const name = compareNames(incoming.name, ex.name);
    const sharedMobile = incoming.mobiles.find((m) => ex.mobiles.includes(m));
    const sharedEmail = personEmails(incoming).find((e) => personEmails(ex).includes(e));
    const key = sharedMobile ? `mobile ${sharedMobile}` : sharedEmail ? `email ${sharedEmail}` : null;

    if (key) {
      const evidence = [`same ${key}`, `name: ${name}`];
      const flags: string[] = [];
      if (name === "conflict" || name === "different") {
        // Hard key contradicted by the name: a shared phone (assistant, family
        // member, recycled SIM) or an OCR slip. Never auto-merge.
        return { action: "propose", targetId: ex.id, level: "person", score: 0.5, evidence, against: [`names disagree (${incoming.name} vs ${ex.name})`] };
      }
      const cs = companySimilarity(incoming.company, ex.company);
      if (incoming.company && ex.company && cs < 0.8) flags.push(`company_changed: ${ex.company} → ${incoming.company}`);
      if (incoming.capturedBy && ex.capturedBy && incoming.capturedBy !== ex.capturedBy) flags.push(`captured_by_two_reps: ${ex.capturedBy}, ${incoming.capturedBy}`);
      return { action: "merge", targetId: ex.id, level: "person", key, evidence, flags };
    }

    // Occluded card: visible characters of name AND company agree, same city → ask, never merge.
    const sameCity = !!incoming.city && !!ex.city && incoming.city.toLowerCase() === ex.city.toLowerCase();
    if (sameCity && (consistentUnderMask(incoming.name, ex.name) || (name !== "different" && name !== "missing")) && consistentUnderMask(incoming.company, ex.company)
        || (sameCity && consistentUnderMask(incoming.name, ex.name) && companySimilarity(incoming.company, ex.company) >= 0.95)) {
      const prop = { action: "propose" as const, targetId: ex.id, level: "person" as const, score: 0.5, evidence: ["card partly occluded; every visible character of name and company matches", "same city"], against: ["identity not confirmable from the visible text alone"] };
      if (!bestProposal || bestProposal.score < prop.score) bestProposal = prop;
      continue;
    }

    // No hard key → Fellegi–Sunter score, proposals only.
    const lv = levels(incoming, ex);
    if (lv.name === "different" || lv.name === "missing") continue; // blocking: need some name signal
    const { weight, parts } = fsWeight(lv, opts.params ?? ACTIVE_FS.params);
    const p = matchProbability(weight, opts.lambda ?? ACTIVE_FS.lambda);
    if (p >= askAbove && (!bestProposal || p > bestProposal.score)) {
      const evidence = Object.entries(lv).filter(([f]) => parts[f as Field] > 0).map(([f, l]) => `${f}: ${l} (+${parts[f as Field].toFixed(1)} bits)`);
      const against = Object.entries(lv).filter(([f]) => parts[f as Field] < 0).map(([f, l]) => `${f}: ${l} (${parts[f as Field].toFixed(1)} bits)`);
      if (incoming.mobiles.length && ex.mobiles.length) against.push("both have mobiles and they differ");
      bestProposal = { action: "propose", targetId: ex.id, level: "person", score: Number(p.toFixed(3)), evidence, against };
    }
  }
  // Two different full mobiles is strong evidence of two people; demote.
  if (bestProposal && bestProposal.against.includes("both have mobiles and they differ") && bestProposal.score < 0.9) {
    return { action: "new", evidence: [`similar to ${bestProposal.targetId} (p=${bestProposal.score}) but different mobiles; kept separate`] };
  }
  return bestProposal ?? { action: "new", evidence: ["no hard key and no close candidate"] };
}

export function resolveAccount(incoming: ERRecord, existing: ERRecord[]): AccountLink {
  for (const ex of existing) {
    if (incoming.gstin && ex.gstin && incoming.gstin === ex.gstin) return { action: "same_account", targetId: ex.id, key: `GSTIN ${incoming.gstin}`, evidence: ["identical GSTIN"] };
    if (incoming.companyDomain && ex.companyDomain && incoming.companyDomain === ex.companyDomain) return { action: "same_account", targetId: ex.id, key: `domain ${incoming.companyDomain}`, evidence: ["same company web/email domain"] };
    const ll = incoming.landlines.find((l) => ex.landlines.includes(l));
    if (ll) return { action: "same_account", targetId: ex.id, key: `landline ${ll}`, evidence: ["same board/landline number"] };
  }
  // Similar names alone are weak ("Sahyadri Pumps" vs "Sahyadri Valves"): ask only for
  // near-identical names, or clearly similar names in the same city.
  let best: { id: string; s: number; sameCity: boolean } | null = null;
  for (const ex of existing) {
    const s = companySimilarity(incoming.company, ex.company);
    const sameCity = !!incoming.city && !!ex.city && incoming.city.toLowerCase() === ex.city.toLowerCase();
    if ((s >= 0.95 || (s >= 0.88 && sameCity)) && (!best || s > best.s)) best = { id: ex.id, s, sameCity };
  }
  if (best) {
    return { action: "propose_account", targetId: best.id, evidence: [`company name similarity ${best.s.toFixed(2)}`, best.sameCity ? "same city" : "city unknown/differs"] };
  }
  return { action: "new_account", evidence: ["no company key or close name"] };
}
