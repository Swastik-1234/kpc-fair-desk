// Deterministic quantity parsing for Hinglish / Devanagari / English trade notes.
// Ported (know-how, rewritten in TS) from the author's IndiaMART voice agent
// (app/agent/entities.py), where "misunderstood quantities" was the top failure.
//
// Rule here: the LLM may PROPOSE a monthly quantity, but it is accepted only if
// the same quantity is actually present in the rep's note / voice transcript.
// "approx 2,000/month", "2k pcs pm", "do hazaar piece har mahine", "dhai hazaar kilo".

const NUM_WORDS: Record<string, number> = {
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, paach: 5, chhe: 6, chhah: 6, che: 6, saat: 7, aath: 8,
  nau: 9, das: 10, gyarah: 11, barah: 12, baarah: 12, pandrah: 15, bees: 20, pachchis: 25, pachees: 25, tees: 30,
  chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15,
  twenty: 20, "twenty-five": 25, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
// Hindi has a unique word for every number below 100.
const HINDI_1_99 = ["", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ", "दस", "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह",
  "सोलह", "सत्रह", "अठारह", "उन्नीस", "बीस", "इक्कीस", "बाईस", "तेईस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताईस",
  "अट्ठाईस", "उनतीस", "तीस", "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस",
  "उनतालीस", "चालीस", "इकतालीस", "बयालीस", "तैंतालीस", "चवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस",
  "उनचास", "पचास", "इक्यावन", "बावन", "तिरेपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ", "साठ",
  "इकसठ", "बासठ", "तिरेसठ", "चौंसठ", "पैंसठ", "छियासठ", "सड़सठ", "अड़सठ", "उनहत्तर", "सत्तर", "इकहत्तर", "बहत्तर",
  "तिहत्तर", "चौहत्तर", "पचहत्तर", "छिहत्तर", "सतहत्तर", "अठहत्तर", "उन्यासी", "अस्सी", "इक्यासी", "बयासी",
  "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी", "नब्बे", "इक्यानवे", "बानवे", "तिरानवे",
  "चौरानवे", "पचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे"];
HINDI_1_99.forEach((w, i) => { if (w) NUM_WORDS[w] = i; });
Object.assign(NUM_WORDS, { "पांच": 5, "छः": 6, "छे": 6, "पैंतालिस": 45 });
const FRACTIONS: Record<string, number> = { dedh: 1.5, "डेढ़": 1.5, dhai: 2.5, dhaai: 2.5, "ढाई": 2.5, half: 0.5, aadha: 0.5, "आधा": 0.5 };
const PREFIX_MOD: Record<string, number> = { sava: 0.25, "सवा": 0.25, saadhe: 0.5, sadhe: 0.5, "साढ़े": 0.5, pone: -0.25, paune: -0.25, "पौने": -0.25 };
const MULT: Record<string, number> = { sau: 100, "सौ": 100, hundred: 100, hazaar: 1000, hazar: 1000, "हज़ार": 1000, "हजार": 1000,
  thousand: 1000, k: 1000, lakh: 100000, lac: 100000, lakhs: 100000, "लाख": 100000, crore: 1e7, cr: 1e7, "करोड़": 1e7 };

export const UNITS: Record<string, string[]> = {
  kg: ["kg", "kgs", "kilo", "kilos", "kilogram", "kilograms", "किलो", "किलोग्राम"],
  tonne: ["ton", "tons", "tonne", "tonnes", "mt", "टन"],
  piece: ["piece", "pieces", "pcs", "pc", "nos", "no", "units", "unit", "पीस", "नग", "castings", "casting", "impellers", "impeller", "shafts", "shaft", "parts", "part"],
  set: ["set", "sets", "सेट"],
};
const UNIT_LOOKUP: Record<string, string> = Object.fromEntries(Object.entries(UNITS).flatMap(([c, as]) => as.map((a) => [a, c])));
const BASE: Record<string, [string, number]> = { kg: ["kg", 1], tonne: ["kg", 1000], piece: ["piece", 1], set: ["piece", 1] };

const nfc = (s: string) => s.normalize("NFC");
const DEV_DIGITS: Record<string, string> = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };
const TOKEN = /\d+(?:[.,]\d+)*k?|[\p{L}\p{M}\-]+/gu;

/** Can x follow `current` inside ONE number? Only into empty lower places ("twenty five"; "35 35" is two numbers). */
function adds(current: number, x: number): boolean {
  if (current === 0) return true;
  if (x >= current || !Number.isInteger(current) || !Number.isInteger(x)) return false;
  return Math.trunc(current) % 10 ** String(Math.trunc(x)).length === 0;
}

function wordsToNumber(tokens: string[]): [number | null, number] {
  let total = 0, current = 0, i = 0, seen = false, mod = 0;
  while (i < tokens.length) {
    const t = tokens[i]!.toLowerCase();
    const km = t.match(/^(\d+(?:\.\d+)?)k$/); // "2k"
    if (km) { if (seen && !adds(current, Number(km[1]) * 1000)) break; total += Number(km[1]) * 1000; seen = true; }
    else if (/^\d+(?:,\d{2,3})*(?:\.\d+)?$/.test(t)) {
      const x = Number(t.replace(/,/g, ""));
      if (seen && !adds(current, x)) break;
      current += x; seen = true;
    } else if (t in NUM_WORDS) {
      if (seen && !adds(current, NUM_WORDS[t]!)) break;
      current += NUM_WORDS[t]!; seen = true;
    } else if (t in FRACTIONS) { current += FRACTIONS[t]!; seen = true; }
    else if (t in PREFIX_MOD && !seen) { mod = PREFIX_MOD[t]!; }
    else if (t in MULT && (seen || mod !== 0 || i === 0)) {
      let base = current || 1;
      base += mod; mod = 0;
      if (MULT[t]! >= 1000) { total += base * MULT[t]!; current = 0; } else current = base * MULT[t]!;
      seen = true;
    } else break;
    i++;
  }
  return seen ? [total + current + mod, i] : [null, 0];
}

export interface Quantity { value: number; unit: string | null; raw: string; perMonth: boolean }

const MONTHLY = /^(\/?\s*(month|mon|mo|mth|m)\b|per\s*month|pm\b|p\.m\.|monthly|a\s*month|every\s*month|har\s*mahine|mahina|mahine|\/\s*mahina|प्रति\s*(माह|महीना|महीने)|हर\s*(माह|महीना|महीने)|महीना|महीने|मासिक)/i;

/** All "<number> [unit]" mentions, with whether each is a per-month figure. */
export function extractQuantities(text: string): Quantity[] {
  const src = nfc(text).replace(/[०-९]/g, (d) => DEV_DIGITS[d] ?? d);
  const out: Quantity[] = [];
  // ", " / ". " end a number ("35, 35" is two); "2,500" and "2.5" stay whole.
  let offset = 0;
  for (const chunk of src.split(/[,.;!?।|](?=\s|$)/)) {
    const toks: { t: string; end: number }[] = [];
    for (const m of chunk.matchAll(TOKEN)) toks.push({ t: m[0], end: offset + (m.index ?? 0) + m[0].length });
    let i = 0;
    while (i < toks.length) {
      const [val, n] = wordsToNumber(toks.slice(i).map((x) => x.t));
      if (val === null) { i++; continue; }
      let unit: string | null = null, used = n;
      const next = toks[i + n]?.t.toLowerCase();
      if (next && UNIT_LOOKUP[next]) { unit = UNIT_LOOKUP[next]!; used++; }
      const after = src.slice(toks[i + used - 1]!.end).trimStart().replace(/^[~≈]?\s*/, "");
      const perMonth = MONTHLY.test(after.replace(/^\/\s*/, "/"));
      out.push({ value: val, unit, raw: toks.slice(i, i + used).map((x) => x.t).join(" "), perMonth });
      i += used;
    }
    offset += chunk.length + 1;
  }
  return out;
}

export function toBase(value: number, unit: string | null): [number, string | null] {
  const b = unit ? BASE[unit] : undefined;
  return b ? [value * b[1], b[0]] : [value, unit];
}

/** Is `claimed` (from the LLM) actually present in `text`? Returns the matching mention or null. */
export function groundQuantity(text: string, claimed: number | null | undefined, opts: { perMonthOnly?: boolean } = {}): Quantity | null {
  if (claimed === null || claimed === undefined || !Number.isFinite(claimed)) return null;
  const qs = extractQuantities(text).filter((q) => !opts.perMonthOnly || q.perMonth);
  return qs.find((q) => Math.abs(q.value - claimed) <= Math.max(0.01 * claimed, 0.5)) ?? null;
}

/** "2,000/month" → 2000, picking the per-month figure if the note has one. */
export function monthlyQuantityIn(text: string): number | null {
  return extractQuantities(text).find((q) => q.perMonth)?.value ?? null;
}
