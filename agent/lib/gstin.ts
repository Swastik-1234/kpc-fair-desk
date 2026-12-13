// GSTIN validation: format, state code, PAN entity type, mod-36 checksum.
// A valid GSTIN is the strongest company key on an Indian card: two cards
// with the same GSTIN are the same legal entity, whatever the logo says.

const CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const GST_STATES: Record<string, string> = {
  "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh",
  "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh",
  "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur",
  "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal",
  "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh",
  "24": "Gujarat", "26": "Dadra & Nagar Haveli and Daman & Diu", "27": "Maharashtra",
  "29": "Karnataka", "30": "Goa", "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu",
  "34": "Puducherry", "35": "Andaman & Nicobar", "36": "Telangana", "37": "Andhra Pradesh",
  "38": "Ladakh", "97": "Other Territory", "99": "Centre Jurisdiction",
};

const PAN_ENTITY: Record<string, string> = {
  C: "company", P: "individual/proprietor", F: "firm/LLP", H: "HUF", A: "association of persons",
  T: "trust", B: "body of individuals", L: "local authority", J: "artificial juridical person", G: "government",
};

export function gstChecksum(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = CHARS.indexOf(first14[i]!);
    const prod = v * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  return CHARS[(36 - (sum % 36)) % 36]!;
}

export interface GstinResult {
  input: string;
  valid: boolean;
  gstin: string | null;
  state?: string;
  pan?: string;
  entityType?: string;
  issues: string[];
}

export function validateGstin(raw: string): GstinResult {
  const g = raw.toUpperCase().replace(/[\s-]/g, "");
  const issues: string[] = [];
  if (/[X?*_]/.test(g) && g.length === 15 && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) {
    return { input: raw, valid: false, gstin: null, issues: ["characters_hidden"] };
  }
  if (g.length !== 15) return { input: raw, valid: false, gstin: null, issues: [`length_${g.length}_not_15`] };
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(g)) {
    return { input: raw, valid: false, gstin: null, issues: ["bad_format"] };
  }
  const stateCode = g.slice(0, 2);
  const state = GST_STATES[stateCode];
  if (!state) issues.push(`unknown_state_code_${stateCode}`);
  const pan = g.slice(2, 12);
  const entityType = PAN_ENTITY[pan[3]!] ?? "unknown";
  const expected = gstChecksum(g.slice(0, 14));
  if (g[14] !== expected) issues.push(`checksum_mismatch (expected ${expected}); likely a misread character`);
  const valid = issues.length === 0;
  return { input: raw, valid, gstin: valid ? g : null, state, pan, entityType, issues };
}

/** Build a valid GSTIN from its parts (used by the synthetic card generator). */
export function makeGstin(stateCode: string, pan: string, entity = "1"): string {
  const first14 = `${stateCode}${pan}${entity}Z`;
  return first14 + gstChecksum(first14);
}
