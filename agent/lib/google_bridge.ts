// Google bridge: a tiny Apps Script web app (apps-script/Code.gs) that mirrors the
// lead book into a Google Sheet and reads/writes the team's Google Calendar.
//
// Why an authored tool and not an eve OpenAPI connection: Apps Script web apps
// answer every call with a 302 to script.googleusercontent.com, and eve's
// OpenAPI connections (correctly) refuse cross-origin redirects because calls
// carry credentials. Our secret travels in the POST body, and the redirect
// target is a one-time content URL, so following it with fetch is safe.
//
// With no GOOGLE_BRIDGE_URL set, everything still works locally: slots come from
// working hours (marked "not checked against a calendar"), meetings become .ics
// files, and the sheet mirror becomes a CSV. Demos and evals need no Google account.

import type { Book } from "./store.ts";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { repName } from "./team.ts";
import { tx } from "./store.ts";
import { recordSyncEvent } from "./lifecycle.ts";

export const bridgeConfigured = () => Boolean(process.env.GOOGLE_BRIDGE_URL && process.env.GOOGLE_BRIDGE_SECRET);

export async function bridge<T = Record<string, unknown>>(action: string, payload: Record<string, unknown> = {}): Promise<T & { ok: boolean; error?: string }> {
  const url = process.env.GOOGLE_BRIDGE_URL;
  const secret = process.env.GOOGLE_BRIDGE_SECRET;
  if (!url || !secret) return { ok: false, error: "Google bridge not configured" } as T & { ok: boolean; error?: string };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) throw new Error("GOOGLE_BRIDGE_URL must be an Apps Script /exec URL");
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret, action, ...payload }),
    redirect: "follow",
    signal: AbortSignal.timeout(25_000),
  });
  const text = await res.text();
  try { return JSON.parse(text) as T & { ok: boolean; error?: string }; }
  catch { return { ok: false, error: `bridge returned ${res.status} (not JSON): check the deployment's access setting` } as T & { ok: boolean; error?: string }; }
}

export interface Slot { start: string; end: string }

/** Working-hours slots without a calendar (10:00–18:00 IST, no lunch hour, no Sundays, ≥ 2 h notice). */
export function localSlots(fromIso: string, days: number, durationMin: number, max: number): Slot[] {
  const out: Slot[] = [];
  const from = new Date(fromIso).getTime();
  for (let d = 0; d < days && out.length < max; d++) {
    const ymd = new Date(from + d * 86_400_000 + 330 * 60_000).toISOString().slice(0, 10);
    const dow = new Date(`${ymd}T12:00:00+05:30`).getUTCDay();
    if (dow === 0) continue;
    for (let m = 600; m + durationMin <= 1080 && out.length < max; m += 30) {
      if (m >= 780 && m < 840) continue;
      const s = new Date(`${ymd}T${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00+05:30`).getTime();
      if (s < from + 2 * 3_600_000) continue;
      out.push({ start: new Date(s).toISOString(), end: new Date(s + durationMin * 60_000).toISOString() });
    }
  }
  return out;
}

export function fmtIn(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleString("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}

/** ₹ in Indian units, as on the desk: 1.37 Cr, 4.5 L, 80,000. */
export function inr(n: number): string {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1).replace(/\.0$/, "")} L`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

/** Rows for the Sheet mirror. Masked phones stay masked; nothing is completed. */
export function sheetRows(b: Book): { leads: string[][]; promises: string[][] } {
  const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  const leads: string[][] = [["Company", "Tier", "Owner", "Also met by", "Est. value / yr", "Person", "Title", "Mobile", "Phone (partly hidden)", "Email", "City", "Category", "Do not quote", "Do not contact", "Next promise due", "Status", "Account id"]];
  for (const a of [...b.accounts].sort((x, y) => (y.estAnnualInr?.high ?? 0) - (x.estAnnualInr?.high ?? 0))) {
    const people = b.contacts.filter((c) => c.accountId === a.id);
    const open = b.commitments.filter((c) => c.accountId === a.id && c.status === "open");
    const next = open.map((c) => c.due ?? c.dueWindow?.to).filter(Boolean).sort()[0] ?? "";
    const sent = b.outbox.some((o) => o.accountId === a.id && o.status === "sent");
    // Same precedence as the desk: a slipped promise outranks "followed up".
    const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
    const slipped = open.some((c) => c.due && c.due < today);
    const status = a.openConflict ? "conflict: Neha to settle" : slipped ? (sent ? "followed up · promise overdue" : "promise overdue") : sent ? "followed up" : b.outbox.some((o) => o.accountId === a.id && o.status === "draft") ? "draft awaiting approval" : "not yet contacted";
    const value = a.estAnnualInr ? `${inr(a.estAnnualInr.low)}–${inr(a.estAnnualInr.high)}` : "";
    for (const c of people.length ? people : [null]) {
      leads.push([s(a.name), s(a.tier), a.ownerId ? repName(a.ownerId) : "", a.coOwners.map(repName).join(", "), value, s(c?.name), s(c?.title), (c?.mobiles ?? []).join(", "), (c?.maskedPhones ?? []).join(", "), (c?.emails ?? []).join(", "), s(c?.city ?? a.city), a.category, a.doNotQuote ? "yes" : "", c?.doNotContact ? "yes" : "", next, status, a.id]);
    }
  }
  const promises: string[][] = [["Due", "Window", "What", "Company", "Promised by", "Status", "Rule", "From the note"]];
  for (const c of [...b.commitments].sort((x, y) => (x.due ?? x.dueWindow?.to ?? "9").localeCompare(y.due ?? y.dueWindow?.to ?? "9"))) {
    const a = b.accounts.find((x) => x.id === c.accountId);
    promises.push([s(c.due), c.dueWindow ? `${c.dueWindow.from} → ${c.dueWindow.to}` : "", c.what, s(a?.name), repName(c.promisedBy), c.status, c.dueRule, c.sourceSnippet]);
  }
  return { leads, promises };
}

/** RFC 5545 calendar file, for when no Google bridge is configured (or in dry-run). */
export function ics(e: { uid: string; title: string; start: string; end: string; description: string; attendees: string[] }): string {
  const t = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (v: string) => v.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Expo Aftermath//Fair Desk//EN", "BEGIN:VEVENT", `UID:${e.uid}`, `DTSTAMP:${t(new Date().toISOString())}`, `DTSTART:${t(e.start)}`, `DTEND:${t(e.end)}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.description)}`, ...e.attendees.map((a) => `ATTENDEE;RSVP=TRUE:mailto:${a}`), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/** Last Sheet sync, kept beside the book (not in it): who/when/how many, plus the Sheet link. */
const SYNC_FILE = () => resolve(dirname(process.env.EXPO_STORE ?? "data/runtime/book.json"), "sheet-sync.json");
export interface SyncRecord { at: string; by: string; leads: number; promises: number; sheetUrl: string | null; ok: boolean; error?: string }
export function recordSync(r: SyncRecord): void {
  const f = SYNC_FILE(); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, JSON.stringify(r, null, 2));
  // Also into the book's sync log, so every push (and every failure) stays visible on the desk.
  tx((b) => recordSyncEvent(b, { at: r.at, integration: "sheets", ok: r.ok, actor: r.by, detail: r.ok ? `${r.leads} leads, ${r.promises} promises mirrored` : `failed: ${r.error ?? "unknown error"}` }));
}
export function lastSync(): SyncRecord | null { const f = SYNC_FILE(); try { return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as SyncRecord) : null; } catch { return null; } }
