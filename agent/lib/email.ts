// Email validation + the one judgement that matters for merging: a free-mail
// domain (gmail, rediffmail…) says nothing about the company. Two people on
// gmail.com are not colleagues.

export const FREE_MAIL = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "rediffmail.com",
  "rediff.com", "hotmail.com", "outlook.com", "live.com", "msn.com", "icloud.com", "me.com",
  "aol.com", "protonmail.com", "proton.me", "zoho.com", "zohomail.in", "gmx.com", "gmx.de",
  "web.de", "mail.com", "yandex.com", "sify.com", "vsnl.net", "vsnl.com", "bsnl.in",
]);

const ROLE_LOCALPARTS = new Set([
  "info", "sales", "contact", "enquiry", "enquiries", "inquiry", "admin", "office", "export",
  "exports", "purchase", "accounts", "marketing", "support", "hello", "mail",
]);

const EU_TLDS = new Set([
  "at", "be", "bg", "hr", "cy", "cz", "dk", "ee", "fi", "fr", "de", "gr", "hu", "ie", "it",
  "lv", "lt", "lu", "mt", "nl", "pl", "pt", "ro", "sk", "si", "es", "se", "eu",
]);

export interface EmailResult {
  input: string;
  valid: boolean;
  email: string | null;
  domain: string | null;
  freeMail: boolean;
  roleAddress: boolean;
  /** Company domain usable as an account key (null for free-mail). */
  companyDomain: string | null;
  /** EU/EEA TLD → GDPR handling (opt-out line, lawful-basis note). */
  gdpr: boolean;
  mx?: "ok" | "none" | "unchecked" | "error";
  issues: string[];
}

const SYNTAX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function validateEmailSyntax(raw: string): EmailResult {
  const issues: string[] = [];
  // Common OCR slips on cards: spaces, "(at)", trailing punctuation.
  const e = raw.trim().toLowerCase().replace(/\s*\(at\)\s*|\s+at\s+/g, "@").replace(/\s+/g, "").replace(/[.,;]+$/, "");
  if (/[?*_]{2,}|x{3,}@/.test(e)) {
    return { input: raw, valid: false, email: null, domain: null, freeMail: false, roleAddress: false, companyDomain: null, gdpr: false, issues: ["characters_hidden"] };
  }
  if (!SYNTAX.test(e) || e.includes("..")) {
    return { input: raw, valid: false, email: null, domain: null, freeMail: false, roleAddress: false, companyDomain: null, gdpr: false, issues: ["bad_syntax"] };
  }
  const [local, domain] = e.split("@") as [string, string];
  const freeMail = FREE_MAIL.has(domain);
  const tld = domain.split(".").pop()!;
  return {
    input: raw, valid: true, email: e, domain, freeMail,
    roleAddress: ROLE_LOCALPARTS.has(local),
    companyDomain: freeMail ? null : registrableDomain(domain),
    gdpr: EU_TLDS.has(tld),
    mx: "unchecked",
    issues,
  };
}

/** Syntax + DNS MX lookup (falls back to A record per RFC 5321). */
export async function validateEmail(raw: string, opts: { checkMx?: boolean; timeoutMs?: number } = {}): Promise<EmailResult> {
  const r = validateEmailSyntax(raw);
  if (!r.valid || opts.checkMx === false) return r;
  const { promises: dns } = await import("node:dns");
  const timeout = new Promise<"timeout">((res) => setTimeout(() => res("timeout"), opts.timeoutMs ?? 3000));
  try {
    const mx = await Promise.race([dns.resolveMx(r.domain!).catch(() => []), timeout]);
    if (mx === "timeout") return { ...r, mx: "error", issues: [...r.issues, "mx_timeout"] };
    if (mx.length > 0) return { ...r, mx: "ok" };
    const a = await dns.resolve4(r.domain!).catch(() => []);
    return a.length > 0 ? { ...r, mx: "ok" } : { ...r, mx: "none", issues: [...r.issues, "domain_has_no_mail_server"] };
  } catch {
    return { ...r, mx: "error" };
  }
}

/** "mail.sahyadripumps.co.in" → "sahyadripumps.co.in"; "www.precitech.in" → "precitech.in". */
export function registrableDomain(host: string): string {
  const h = host.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  const parts = h.split(".");
  const twoLevel = ["co.in", "co.uk", "com.au", "net.in", "org.in", "firm.in", "gen.in", "ind.in", "com.br", "co.za"];
  const last2 = parts.slice(-2).join(".");
  if (twoLevel.includes(last2) && parts.length >= 3) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

export function websiteDomain(raw: string): string | null {
  const w = raw.trim().toLowerCase();
  if (!/^(https?:\/\/)?(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/.test(w)) return null;
  const d = registrableDomain(w);
  return FREE_MAIL.has(d) ? null : d;
}
