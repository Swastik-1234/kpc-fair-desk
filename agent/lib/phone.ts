// Indian phone normalisation. Deterministic and explainable: the model only
// transcribes what it sees; this code decides what the number *is*.
//
// Hard rule: a number with hidden or missing digits is never completed.
// It stays a masked partial (e.g. "+91 98XXX X4521") and is unusable for
// sending or for auto-merging people.

export type PhoneKind = "mobile" | "landline" | "tollfree" | "intl" | "partial" | "invalid";

export interface PhoneResult {
  input: string;
  kind: PhoneKind;
  /** E.164, only when every digit was read. */
  e164: string | null;
  /** Human display; for partials, the digits we have with X for the rest. */
  display: string;
  stdCode?: string;
  stdCity?: string;
  issues: string[];
}

// STD codes (without trunk 0) → city. Longest-prefix match. Covers the
// engineering-trade belts likely at a Pragati Maidan fair; extend as needed.
const STD: Record<string, string> = {
  "11": "Delhi", "22": "Mumbai", "33": "Kolkata", "44": "Chennai", "80": "Bengaluru",
  "40": "Hyderabad", "20": "Pune", "79": "Ahmedabad", "281": "Rajkot", "261": "Surat",
  "265": "Vadodara", "288": "Jamnagar", "278": "Bhavnagar", "2836": "Gandhidham",
  "141": "Jaipur", "422": "Coimbatore", "452": "Madurai", "431": "Tiruchirappalli",
  "427": "Salem", "484": "Kochi", "471": "Thiruvananthapuram", "161": "Ludhiana",
  "172": "Chandigarh", "120": "Noida/Ghaziabad", "124": "Gurugram", "129": "Faridabad",
  "231": "Kolhapur", "712": "Nagpur", "253": "Nashik", "240": "Aurangabad",
  "522": "Lucknow", "512": "Kanpur", "674": "Bhubaneswar", "361": "Guwahati",
  "755": "Bhopal", "731": "Indore", "821": "Mysuru", "836": "Hubballi", "832": "Panaji",
  "657": "Jamshedpur", "651": "Ranchi", "135": "Dehradun", "191": "Jammu", "181": "Jalandhar",
  "2692": "Anand", "2827": "Morbi", "2822": "Morbi", "260": "Vapi", "250": "Vasai-Virar",
  "251": "Kalyan", "217": "Solapur", "233": "Sangli", "416": "Vellore", "424": "Erode",
  "421": "Tiruppur", "413": "Puducherry", "870": "Warangal", "891": "Visakhapatnam",
  "866": "Vijayawada", "863": "Guntur",
};

const MASK_CHARS = /[xX?*_•·#]/;

function cityAliases(city: string): string[] {
  return city.toLowerCase().split("/").map((s) => s.trim());
}

function matchStd(national: string): { code: string; city: string } | undefined {
  for (const len of [4, 3, 2]) {
    const code = national.slice(0, len);
    if (STD[code]) return { code, city: STD[code] };
  }
  return undefined;
}

function maskDisplay(raw: string): string {
  return raw.replace(MASK_CHARS, "X").replace(/[xX?*_•·#]/g, "X").replace(/\s+/g, " ").trim();
}

/**
 * @param raw          what the card says, e.g. "+91 98250 1x4x1", "0281-2384512", "98250 14521"
 * @param addressCity  city printed on the card, used for an STD cross-check
 */
export function normalizePhone(raw: string, addressCity?: string): PhoneResult {
  const input = raw;
  const issues: string[] = [];
  const trimmed = raw.trim();

  if (trimmed === "" ) {
    return { input, kind: "invalid", e164: null, display: "", issues: ["empty"] };
  }

  // Hidden digits: never guess, keep a masked partial.
  if (MASK_CHARS.test(trimmed.replace(/^\+/, ""))) {
    return { input, kind: "partial", e164: null, display: maskDisplay(trimmed), issues: ["digits_hidden"] };
  }

  const hasPlus = trimmed.startsWith("+");
  let digits = trimmed.replace(/\D/g, "");

  // Foreign numbers: keep as given if plausibly E.164.
  if (hasPlus && !digits.startsWith("91")) {
    if (digits.length >= 8 && digits.length <= 15) {
      return { input, kind: "intl", e164: `+${digits}`, display: `+${digits}`, issues };
    }
    return { input, kind: "invalid", e164: null, display: trimmed, issues: ["bad_length"] };
  }
  if (digits.startsWith("00") && !digits.startsWith("0091")) {
    const d = digits.slice(2);
    if (d.length >= 8 && d.length <= 15) return { input, kind: "intl", e164: `+${d}`, display: `+${d}`, issues };
  }

  // Strip country code / trunk prefix to get the 10-digit national number.
  if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (hasPlus && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);

  if (/^1800\d{6,7}$/.test(digits) || /^01800/.test(trimmed.replace(/\D/g, ""))) {
    return { input, kind: "tollfree", e164: null, display: digits, issues: ["toll_free_not_personal"] };
  }

  if (digits.length < 10) {
    // Too short: a digit is missing (thumb, crop). Treat exactly like hidden digits.
    return {
      input, kind: "partial", e164: null,
      display: `${digits}${"X".repeat(10 - digits.length)} (incomplete)`,
      issues: ["too_few_digits"],
    };
  }
  if (digits.length > 10) {
    return { input, kind: "invalid", e164: null, display: trimmed, issues: ["too_many_digits"] };
  }

  if (/^[6-9]/.test(digits)) {
    const e164 = `+91${digits}`;
    return { input, kind: "mobile", e164, display: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`, issues };
  }

  const std = matchStd(digits);
  if (!std) {
    issues.push("unknown_std_code");
    return { input, kind: "landline", e164: `+91${digits}`, display: `+91 ${digits}`, issues };
  }
  const result: PhoneResult = {
    input, kind: "landline", e164: `+91${digits}`,
    display: `+91 ${std.code} ${digits.slice(std.code.length)}`,
    stdCode: std.code, stdCity: std.city, issues,
  };
  if (addressCity) {
    const a = addressCity.toLowerCase();
    if (!cityAliases(std.city).some((c) => a.includes(c) || c.includes(a))) {
      issues.push(`std_city_mismatch: STD ${std.code} is ${std.city}, card address says ${addressCity}`);
    }
  }
  return result;
}

/** A WhatsApp send needs a complete mobile number. */
export function isWhatsAppable(p: PhoneResult): boolean {
  return p.kind === "mobile" && p.e164 !== null;
}
