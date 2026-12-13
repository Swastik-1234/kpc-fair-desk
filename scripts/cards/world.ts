// A fictional world of fair visitors, built to contain the traps that break
// real lead lists. Company domains are *.example (reserved, can never be real).
// Free-mail addresses use real providers (needed to test the free-mail rule)
// with random digit suffixes; phone numbers are random. Nothing here is ever
// contacted: evals run with EXPO_SEND_MODE=dryrun.

import { makeGstin } from "../../agent/lib/gstin.ts";

export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0 || 1; }
  next(): number { this.s ^= this.s << 13; this.s ^= this.s >>> 17; this.s ^= this.s << 5; return (this.s >>> 0) / 4294967296; }
  int(a: number, b: number): number { return a + Math.floor(this.next() * (b - a + 1)); }
  pick<T>(xs: readonly T[]): T { return xs[Math.floor(this.next() * xs.length)]!; }
  chance(p: number): boolean { return this.next() < p; }
  digits(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += String(this.int(0, 9)); return s; }
}

export interface City { name: string; std: string; state: string; gstState: string; region: "west" | "north" | "south" | "east"; pin: string }
export const CITIES: City[] = [
  { name: "Pune", std: "20", state: "Maharashtra", gstState: "27", region: "west", pin: "4110" },
  { name: "Mumbai", std: "22", state: "Maharashtra", gstState: "27", region: "west", pin: "4000" },
  { name: "Ahmedabad", std: "79", state: "Gujarat", gstState: "24", region: "west", pin: "3800" },
  { name: "Rajkot", std: "281", state: "Gujarat", gstState: "24", region: "west", pin: "3600" },
  { name: "Vadodara", std: "265", state: "Gujarat", gstState: "24", region: "west", pin: "3900" },
  { name: "Coimbatore", std: "422", state: "Tamil Nadu", gstState: "33", region: "south", pin: "6410" },
  { name: "Chennai", std: "44", state: "Tamil Nadu", gstState: "33", region: "south", pin: "6000" },
  { name: "Bengaluru", std: "80", state: "Karnataka", gstState: "29", region: "south", pin: "5600" },
  { name: "Delhi", std: "11", state: "Delhi", gstState: "07", region: "north", pin: "1100" },
  { name: "Faridabad", std: "129", state: "Haryana", gstState: "06", region: "north", pin: "1210" },
  { name: "Ludhiana", std: "161", state: "Punjab", gstState: "03", region: "north", pin: "1410" },
  { name: "Jaipur", std: "141", state: "Rajasthan", gstState: "08", region: "north", pin: "3020" },
  { name: "Kolhapur", std: "231", state: "Maharashtra", gstState: "27", region: "west", pin: "4160" },
  { name: "Kolkata", std: "33", state: "West Bengal", gstState: "19", region: "east", pin: "7000" },
];

const GIVEN: Record<string, string[]> = {
  west: ["Vikram", "Rohan", "Snehal", "Amit", "Pooja", "Hardik", "Nirav", "Kiran", "Sagar", "Meera", "Jignesh", "Prakash"],
  north: ["Rajesh", "Ankit", "Simran", "Gurpreet", "Neeraj", "Sunita", "Harish", "Manoj", "Deepika", "Vivek", "Arjun", "Kavita"],
  south: ["Ramesh", "Senthil", "Lakshmi", "Karthik", "Priya", "Murali", "Anand", "Divya", "Suresh", "Bala", "Revathi", "Ganesh"],
  east: ["Subhash", "Arindam", "Moumita", "Sourav", "Ishita", "Debashis"],
};
const SUR: Record<string, string[]> = {
  west: ["Desai", "Patel", "Shah", "Kulkarni", "Joshi", "Mehta", "Parikh", "Deshpande", "Vora", "Gandhi"],
  north: ["Sharma", "Gupta", "Singh", "Malhotra", "Arora", "Bansal", "Verma", "Tiwari", "Saxena", "Chopra"],
  south: ["Krishnan", "Subramanian", "Iyer", "Raghavan", "Natarajan", "Reddy", "Nair", "Rao", "Venkatesh", "Pillai"],
  east: ["Banerjee", "Das", "Ghosh", "Sen", "Mukherjee", "Roy"],
};
// Native-script renderings of a few names, for bilingual cards.
export const NATIVE: Record<string, { script: "tamil" | "gujarati" | "devanagari"; text: string }> = {
  "Ramesh Krishnan": { script: "tamil", text: "ரமேஷ் கிருஷ்ணன்" },
  "Senthil Natarajan": { script: "tamil", text: "செந்தில் நடராஜன்" },
  "Lakshmi Raghavan": { script: "tamil", text: "லட்சுமி ராகவன்" },
  "Murali Subramanian": { script: "tamil", text: "முரளி சுப்பிரமணியன்" },
  "Hardik Patel": { script: "gujarati", text: "હાર્દિક પટેલ" },
  "Nirav Shah": { script: "gujarati", text: "નિરવ શાહ" },
  "Jignesh Parikh": { script: "gujarati", text: "જીજ્ઞેશ પરીખ" },
  "Snehal Desai": { script: "gujarati", text: "સ્નેહલ દેસાઈ" },
  "Rajesh Sharma": { script: "devanagari", text: "राजेश शर्मा" },
  "Ankit Gupta": { script: "devanagari", text: "अंकित गुप्ता" },
  "Sunita Verma": { script: "devanagari", text: "सुनीता वर्मा" },
  "Neeraj Bansal": { script: "devanagari", text: "नीरज बंसल" },
  "Karthik Iyer": { script: "tamil", text: "கார்த்திக் ஐயர்" },
  "Anand Pillai": { script: "tamil", text: "ஆனந்த் பிள்ளை" },
  "Ganesh Natarajan": { script: "tamil", text: "கணேஷ் நடராஜன்" },
  "Kiran Joshi": { script: "gujarati", text: "કિરણ જોશી" },
  "Meera Mehta": { script: "gujarati", text: "મીરા મહેતા" },
  "Prakash Vora": { script: "gujarati", text: "પ્રકાશ વોરા" },
  "Vivek Saxena": { script: "devanagari", text: "विवेक सक्सेना" },
  "Kavita Arora": { script: "devanagari", text: "कविता अरोड़ा" },
  "Harish Malhotra": { script: "devanagari", text: "हरीश मल्होत्रा" },
};

/**
 * Identity split: every (given, surname) pair belongs to exactly one split,
 * decided by a stable hash, so no test person's name is ever seen in training.
 */
export type SplitKind = "train" | "test";
let ACTIVE_SPLIT: SplitKind = "test";
export function setSplit(k: SplitKind): void { ACTIVE_SPLIT = k; }
export function nameSplit(given: string, surname: string): SplitKind {
  let h = 2166136261;
  for (const ch of `${given} ${surname}`.toLowerCase()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h % 4 === 0 ? "test" : "train";
}
export function nativeKeysFor(k: SplitKind): string[] {
  return Object.keys(NATIVE).filter((n) => { const [g, s] = n.split(" ") as [string, string]; return nameSplit(g, s) === k; });
}

const CO_A = ["Sahyadri", "Kaveri", "Narmada", "Shakti", "Precision", "Orbit", "Vardhman", "Bharat", "Sigma", "Apex", "Unique", "Ganga", "Trident", "Pioneer", "Navkar", "Shree Ram", "Venus", "Akshar", "Om Sai", "Royal"];
const CO_B: Record<string, string[]> = {
  buyer: ["Pumps", "Valves", "Flow Controls", "Agro Implements", "Tractor Parts", "Compressors", "Hydraulics", "Auto Components", "Motors & Pumps"],
  competitor: ["Castings", "Precision Castings", "Investment Castings", "Foundry Works", "Cast Tech"],
  supplier: ["Steel & Alloys", "Metals", "Ferro Alloys", "Wax & Chemicals", "Machine Tools"],
  service: ["Logistics", "Infotech", "Consultants"],
};
const SUFFIX = ["Pvt. Ltd.", "Private Limited", "Industries", "LLP", "& Co.", "Engineering Pvt. Ltd."];
const TITLES = { senior: ["Director", "Managing Director", "Proprietor", "Head – Purchase", "Purchase Manager", "Plant Head", "Partner", "GM – Sourcing"], junior: ["Purchase Executive", "Sales Executive", "Engineer – QA", "Trainee Engineer"] };

export interface Company { id: string; name: string; slug: string; category: "buyer" | "competitor" | "supplier" | "service"; city: City; landline: string; gstin: string | null; website: string | null }
export interface Person { id: string; given: string; surname: string; title: string; mobile: string; email: string | null; company: Company }

const USED_BASES = new Set<string>();
export function makeCompany(r: Rng, i: number, category: Company["category"]): Company {
  const city = r.pick(CITIES);
  // A base name maps to one web domain, so two companies must never share it.
  let base = `${r.pick(CO_A)} ${r.pick(CO_B[category]!)}`;
  for (let t = 0; USED_BASES.has(base) && t < 500; t++) base = `${r.pick(CO_A)} ${r.pick(CO_B[category]!)}${t > 200 ? ` ${r.pick(["Systems", "Engineers", "Tech", "Global"])}` : ""}`;
  USED_BASES.add(base);
  const name = `${base} ${r.pick(SUFFIX)}`;
  const slug = base.toLowerCase().replace(/[^a-z]/g, "");
  const landline = `0${city.std}-${r.int(2, 6)}${r.digits(9 - city.std.length)}`;
  const pan = `AA${String.fromCharCode(65 + r.int(0, 25))}${r.pick(["C", "F", "P"])}${String.fromCharCode(65 + r.int(0, 25))}${r.digits(4)}${String.fromCharCode(65 + r.int(0, 25))}`;
  return { id: `co${i}`, name, slug, category, city, landline, gstin: r.chance(0.55) ? makeGstin(city.gstState, pan) : null, website: r.chance(0.8) ? `www.${slug}.example` : null };
}

export function makePerson(r: Rng, i: number, company: Company, opts: { given?: string; surname?: string } = {}): Person {
  const region = company.city.region;
  let given = opts.given ?? r.pick(GIVEN[region]!);
  let surname = opts.surname ?? r.pick(SUR[region]!);
  for (let tries = 0; !opts.given && nameSplit(given, surname) !== ACTIVE_SPLIT && tries < 200; tries++) {
    given = r.pick(GIVEN[region]!); surname = r.pick(SUR[region]!);
  }
  const title = r.chance(0.75) ? r.pick(TITLES.senior) : r.pick(TITLES.junior);
  const mobile = `${r.pick(["9", "8", "7", "6"])}${r.digits(9)}`;
  const free = r.chance(0.2);
  const email = r.chance(0.92) ? (free ? `${given.toLowerCase()}${surname.toLowerCase()}${r.digits(3)}@${r.pick(["gmail.com", "yahoo.co.in", "rediffmail.com"])}` : `${given.toLowerCase()}${r.chance(0.5) ? "." + surname.toLowerCase() : ""}@${company.slug}.example`) : null;
  return { id: `p${i}`, given, surname, title, mobile, email, company };
}
