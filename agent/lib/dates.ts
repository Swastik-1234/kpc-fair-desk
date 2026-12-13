// Resolve the loose time phrases salespeople scribble ("Tue", "by 15th",
// "kal", "next week", "Nov") into calendar dates, relative to when the card
// photo was taken (EXIF time, else message time). Asia/Kolkata throughout.
//
// The LLM only extracts the phrase; this code decides the date, so the same
// note always yields the same due date and the rule used is shown.

export interface ResolvedDate {
  phrase: string;
  /** YYYY-MM-DD, when a single day is meant. */
  date: string | null;
  /** For month-level or week-level phrases ("November", "next week"). */
  window: { from: string; to: string } | null;
  rule: string;
  ambiguous: boolean;
  note?: string;
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const DAY_ALIASES: Record<string, number> = {
  sun: 0, sunday: 0, ravivar: 0, itwar: 0,
  mon: 1, monday: 1, somvar: 1,
  tue: 2, tues: 2, tuesday: 2, mangalvar: 2, mangal: 2,
  wed: 3, weds: 3, wednesday: 3, budhvar: 3, budh: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4, guruvar: 4, guru: 4, brihaspativar: 4,
  fri: 5, friday: 5, shukravar: 5, shukra: 5,
  sat: 6, saturday: 6, shanivar: 6, shani: 6,
};
const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
  jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

/** IST calendar date (y, m, d) for an instant. */
export function istDate(iso: string): { y: number; m: number; d: number; dow: number } {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) throw new Error(`bad anchor time: ${iso}`);
  const ist = new Date(t.getTime() + 330 * 60_000);
  return { y: ist.getUTCFullYear(), m: ist.getUTCMonth() + 1, d: ist.getUTCDate(), dow: ist.getUTCDay() };
}

function ymd(y: number, m: number, d: number): string {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toISOString().slice(0, 10);
}
function addDays(date: string, n: number): string {
  const dt = new Date(`${date}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}
function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/**
 * @param phrase  e.g. "Tue", "by 15th", "next Tuesday", "kal", "15/12", "15 Dec", "Nov", "in 3 days"
 * @param anchorIso  when the note was written (photo EXIF / message time), ISO string
 */
export function resolveDate(phrase: string, anchorIso: string): ResolvedDate {
  const raw = phrase;
  // Devanagari → the Roman forms below (voice notes come back from Sarvam in Devanagari).
  const DEV: [RegExp, string][] = [[/[०-९]/g, ""], [/तारीख|तारिख/g, "tarikh"], [/तक/g, "tak"], [/को/g, "ko"], [/परसों/g, "parso"], [/कल/g, "kal"], [/आज/g, "aaj"],
    [/अगले\s*(हफ्ते|हफ़्ते|सप्ताह)/g, "agle hafte"], [/सोमवार/g, "somvar"], [/मंगलवार/g, "mangalvar"], [/बुधवार/g, "budhvar"], [/गुरुवार|बृहस्पतिवार/g, "guruvar"], [/शुक्रवार/g, "shukravar"], [/शनिवार/g, "shanivar"], [/रविवार|इतवार/g, "ravivar"]];
  let romanised = phrase;
  for (const [re, to] of DEV) romanised = re.source === "[०-९]" ? romanised.replace(re, (d) => String("०१२३४५६७८९".indexOf(d))) : romanised.replace(re, to);
  const p = romanised.toLowerCase().replace(/[.,!]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(by|before|on|till|until|tak|se pehle)\s+/, "").replace(/\s+(tak|ko|se pehle|tk)$/, "");
  const a = istDate(anchorIso);
  const today = ymd(a.y, a.m, a.d);
  const out = (date: string | null, rule: string, ambiguous = false, note?: string, window: ResolvedDate["window"] = null): ResolvedDate =>
    ({ phrase: raw, date, window, rule, ambiguous, ...(note ? { note } : {}) });

  if (/^(today|aaj|aj)$/.test(p)) return out(today, "today");
  if (/^(tomorrow|tmrw|tmr|kal)$/.test(p)) {
    // "kal" is both yesterday and tomorrow in Hindi; in a to-do note it means tomorrow.
    return out(addDays(today, 1), "tomorrow", p === "kal", p === "kal" ? "'kal' read as tomorrow (forward-looking note)" : undefined);
  }
  if (/^(day after tomorrow|parso|parson)$/.test(p)) return out(addDays(today, 2), "day after tomorrow", p !== "day after tomorrow");

  let m = p.match(/^in (\d{1,2}) (day|days|din)$/) ?? p.match(/^(\d{1,2}) (din|days) (mein|me|main)$/);
  if (m) return out(addDays(today, Number(m[1])), `anchor + ${m[1]} days`);

  m = p.match(/^in (\d{1,2}) (week|weeks)$/);
  if (m) return out(addDays(today, 7 * Number(m[1])), `anchor + ${m[1]} weeks`);

  if (/^(next week|agle hafte|agle week|next wk)$/.test(p)) {
    const toMon = ((8 - a.dow) % 7) || 7;
    const from = addDays(today, toMon);
    return out(null, "next calendar week (Mon–Sat)", false, undefined, { from, to: addDays(from, 5) });
  }
  if (/^(end of (the )?month|month end|eom)$/.test(p)) return out(ymd(a.y, a.m, daysInMonth(a.y, a.m)), "last day of anchor month");

  // Weekday, optionally "next"/"this"/"agle".
  m = p.match(/^(next |this |agle |is )?([a-z]+)$/);
  if (m && DAY_ALIASES[m[2]!] !== undefined) {
    const target = DAY_ALIASES[m[2]!]!;
    let delta = (target - a.dow + 7) % 7;
    let ambiguous = false;
    let note: string | undefined;
    if (delta === 0) { delta = 7; ambiguous = true; note = `note written on a ${DAYS[target]}; read as next week's`; }
    if (m[1]?.trim() === "next" || m[1]?.trim() === "agle") {
      // "next Tuesday" said on a Saturday is ambiguous (3 days vs 10 days). We take the nearest
      // occurrence after anchor unless it falls within 2 days, which people rarely call "next".
      if (delta <= 2) { delta += 7; }
      ambiguous = true;
      note = note ?? "'next <day>' is ambiguous in Indian English; confirm with the rep if it matters";
    }
    return out(addDays(today, delta), `next ${DAYS[target]} after anchor`, ambiguous, note);
  }

  // "15th", "15", "15 tarikh" → that day of the anchor month if still ahead, else next month.
  m = p.match(/^(\d{1,2})(st|nd|rd|th)?( tarikh| tareekh| ko)?$/);
  if (m) {
    const d = Number(m[1]);
    if (d < 1 || d > 31) return out(null, "invalid day", true);
    let y = a.y, mo = a.m;
    // "by the 12th" said on the 12th means today, not next month (same as explicit day+month).
    if (d < a.d) { mo += 1; if (mo > 12) { mo = 1; y += 1; } }
    if (d > daysInMonth(y, mo)) return out(null, `day ${d} does not exist in month ${mo}`, true);
    if (d === a.d) return out(ymd(y, mo, d), "day-of-month is today", true, "today, or this date next month? confirm");
    return out(ymd(y, mo, d), d < a.d ? "day-of-month already passed → next month" : "day-of-month in anchor month");
  }

  // "15 dec", "dec 15", "15/12", "15-12", "15.12.26"
  m = p.match(/^(\d{1,2})(st|nd|rd|th)? ([a-z]+)$/) ?? null;
  let day: number | undefined, mon: number | undefined, yr: number | undefined;
  if (m && MONTHS[m[3]!]) { day = Number(m[1]); mon = MONTHS[m[3]!]; }
  const m2 = p.match(/^([a-z]+) (\d{1,2})(st|nd|rd|th)?$/);
  if (m2 && MONTHS[m2[1]!]) { day = Number(m2[2]); mon = MONTHS[m2[1]!]; }
  const m3 = p.match(/^(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?$/);
  if (m3) {
    // Indian convention: DD/MM.
    day = Number(m3[1]); mon = Number(m3[2]);
    if (m3[3]) yr = Number(m3[3].length === 2 ? `20${m3[3]}` : m3[3]);
    if (mon > 12) return out(null, "DD/MM expected (Indian convention); month > 12", true);
  }
  if (day !== undefined && mon !== undefined) {
    let y = yr ?? a.y;
    if (yr === undefined && (mon < a.m || (mon === a.m && day < a.d))) y += 1;
    if (day > daysInMonth(y, mon)) return out(null, "no such date", true);
    const resolved = ymd(y, mon, day);
    if (yr === undefined && daysBetween(today, resolved) > 300) {
      // "30/11" written on 1 Dec: almost certainly a date already past (or a slip), not next year.
      return out(resolved, "explicit day+month, next occurrence", true, "this date has already passed this year; confirm with the rep");
    }
    if (yr !== undefined && daysBetween(today, resolved) < 0) return out(resolved, "explicit date", true, "explicit date is in the past");
    return out(resolved, yr ? "explicit date" : "explicit day+month, next occurrence");
  }

  // Month only → window ("visiting India in November").
  if (MONTHS[p] !== undefined || /^(in |early |mid |late )?[a-z]+$/.test(p)) {
    const mm = p.match(/^(in |early |mid |late )?([a-z]+)$/);
    const mon2 = mm ? MONTHS[mm[2]!] : undefined;
    if (mon2) {
      let y = a.y;
      if (mon2 < a.m) y += 1;
      const dim = daysInMonth(y, mon2);
      const part = mm![1]?.trim();
      const [f, t] = part === "early" ? [1, 10] : part === "mid" ? [11, 20] : part === "late" ? [21, dim] : [1, dim];
      const justEnded = mon2 === (a.m === 1 ? 12 : a.m - 1);
      const why = mon2 === a.m ? "same month as anchor: this month or next year?"
        : justEnded ? "that month has just ended: next year, or an out-of-date note? Confirm with the buyer" : undefined;
      return out(null, `month window${part ? ` (${part})` : ""}`, why !== undefined, why,
        { from: ymd(y, mon2, f), to: ymd(y, mon2, t) });
    }
  }

  return out(null, "unrecognised", true, "ask the rep for a date");
}
