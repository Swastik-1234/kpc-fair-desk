// Name and company-name normalisation + string similarity used by the
// entity resolver. Indian specifics: initials ("R. Krishnan"), honorifics
// ("Shri", "Mr."), suffixes ("ji"), company legal forms ("Pvt. Ltd.").

const HONORIFICS = /\b(mr|mrs|ms|miss|dr|er|shri|sri|smt|kumari|prof|capt|col|mx)\.?\s+/g;
const COMPANY_SUFFIX = /\b(private|pvt|limited|ltd|llp|inc|co|company|corp|corporation|gmbh|bv|b\.v|srl|s\.r\.l|sa|s\.a|spa|ag|plc|industries|industry|inds|enterprises|enterprise|engineering|engg|works|solutions|international|intl|india|exports|impex|traders|trading|and|&|the|m\/s)\b\.?/g;

export function normPersonName(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(HONORIFICS, " ").replace(/\bji\b/g, " ").replace(/[^a-z\s.]/g, " ")
    .replace(/\./g, ". ").replace(/\s+/g, " ").trim();
}

export function normCompany(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9&\s./]/g, " ").replace(COMPANY_SUFFIX, " ").replace(/[./]/g, " ")
    .replace(/\s+/g, " ").trim();
}

/** Jaro-Winkler similarity in [0,1]. */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const am = new Array<boolean>(a.length).fill(false);
  const bm = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - range); j < Math.min(b.length, i + range + 1); j++) {
      if (bm[j] || a[i] !== b[j]) continue;
      am[i] = bm[j] = true; matches++; break;
    }
  }
  if (!matches) return 0;
  let t = 0, k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!am[i]) continue;
    while (!bm[k]) k++;
    if (a[i] !== b[k]) t++;
    k++;
  }
  const jaro = (matches / a.length + matches / b.length + (matches - t / 2) / matches) / 3;
  let l = 0;
  while (l < 4 && a[l] === b[l]) l++;
  return jaro + l * 0.1 * (1 - jaro);
}

/**
 * Person-name agreement level, aware of initials:
 *  "exact"      ramesh krishnan = ramesh krishnan
 *  "initials"   r. krishnan ~ ramesh krishnan (surname equal, initials consistent)
 *  "fuzzy"      high JW (spelling variants: Vikram / Vikrum)
 *  "conflict"   same surname, different given names (R. Krishnan vs S. Krishnan)
 *  "different"
 */
export type NameAgreement = "exact" | "initials" | "fuzzy" | "conflict" | "different" | "missing";

export function compareNames(a?: string | null, b?: string | null): NameAgreement {
  if (!a || !b) return "missing";
  const x = normPersonName(a), y = normPersonName(b);
  if (!x || !y) return "missing";
  if (x === y) return "exact";
  const xt = x.split(" ").filter(Boolean), yt = y.split(" ").filter(Boolean);
  const xs = xt[xt.length - 1]!, ys = yt[yt.length - 1]!;
  const xg = xt.slice(0, -1), yg = yt.slice(0, -1);
  const surnameSame = xs.replace(/\./g, "") === ys.replace(/\./g, "") || jaroWinkler(xs, ys) > 0.94;
  if (surnameSame) {
    if (!xg.length || !yg.length) return "initials";
    const consistent = xg.every((g, i) => {
      const h = yg[i];
      if (!h) return true;
      const g0 = g.replace(/\./g, ""), h0 = h.replace(/\./g, "");
      if (g.endsWith(".") || h.endsWith(".") || g0.length === 1 || h0.length === 1) return g0[0] === h0[0];
      return jaroWinkler(g0, h0) > 0.88;
    });
    if (consistent) return xg.some((g) => g.endsWith(".") || g.replace(/\./g, "").length === 1) || yg.some((g) => g.endsWith(".") || g.replace(/\./g, "").length === 1) ? "initials" : "fuzzy";
    return "conflict";
  }
  return jaroWinkler(x, y) > 0.93 ? "fuzzy" : "different";
}

/**
 * Similarity when one side was partly occluded on the card ("Royal ValvXX XXdustries"):
 * compare position by position on the raw lower-cased strings, treating X/x in the
 * MASKED string as a wildcard. Only used when at least 60% of characters are visible.
 */
export function maskedSimilarity(masked: string, clear: string): number | null {
  const m = masked.toLowerCase(), c = clear.toLowerCase();
  if (!/x{2,}/.test(m) || m.length !== c.length) return null;
  let vis = 0, ok = 0;
  for (let i = 0; i < m.length; i++) { if (m[i] === "x") continue; vis++; if (m[i] === c[i]) ok++; }
  return vis / m.length >= 0.45 ? ok / vis : null;
}

/**
 * True when one side was occluded (contains a run of X) and every VISIBLE
 * character agrees with the other side, with ≥45% visible. Used only to ASK a
 * human ("occluded card, visible characters match"), never to merge.
 */
export function consistentUnderMask(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const ab = /X{2,}|\bX/.test(a) ? maskedSimilarity(a, b) : null;
  const ba = /X{2,}|\bX/.test(b) ? maskedSimilarity(b, a) : null;
  const sim = ab ?? ba;
  return sim !== null && sim === 1;
}

export function companySimilarity(a?: string | null, b?: string | null): number {
  if (!a || !b) return 0;
  const ms = maskedSimilarity(a, b) ?? maskedSimilarity(b, a);
  if (ms !== null) return ms >= 0.98 ? 0.96 : ms * 0.9; // capped below "exact": occluded evidence is weaker
  const x = normCompany(a), y = normCompany(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  // Token-set overlap plus JW on the joined string.
  const xt = new Set(x.split(" ")), yt = new Set(y.split(" "));
  const inter = [...xt].filter((t) => yt.has(t)).length;
  const jacc = inter / new Set([...xt, ...yt]).size;
  return Math.max(jacc, jaroWinkler(x.replace(/ /g, ""), y.replace(/ /g, "")) - 0.05);
}
