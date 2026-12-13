// The team's shared lead book. One JSON file (atomic writes) so the agent runs
// with zero setup; mirrored to Google Sheets when a connection is configured.
// Every mutation appends to an audit ledger (who, what, why) — useful for the
// demo, for DPDP-style accountability, and for debugging judgement.

import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { Category, Tier } from "./score.ts";

export interface FieldValue { value: string | null; confidence: number; status: "read" | "partial" | "unreadable" | "absent"; masked?: string | null; script?: string | null; romanised?: string | null }

export interface Capture {
  id: string;
  capturedBy: string;           // salesperson id
  capturedAt: string;           // ISO (EXIF or message time)
  source: "photo" | "voice" | "text";
  /** Where it came in (Sansan stamps owner + date + event on every card). */
  channel?: "telegram" | "phone" | "desk" | "chat" | null;
  event?: string | null;
  attachmentPath?: string;
  fields: Record<string, FieldValue>;
  note?: string | null;
  /** What the note meant (model-extracted, code-checked), kept so account scores use ALL captures. */
  signals?: { productAsks: string[]; monthlyQty?: number | null; unitWeightKg?: number | null; interestWords?: string[]; repTemperature?: "hot" | "warm" | "cold" | null };
  contactId?: string;
  accountId?: string;
}

export interface Contact {
  id: string; accountId: string; name: string | null; nameNative?: string | null; title: string | null;
  mobiles: string[]; maskedPhones: string[]; landlines: string[]; emails: string[];
  city: string | null; captureIds: string[]; capturedBy: string[];
  purpose: string;               // why we hold this data (DPDP s.7(a) context)
  doNotContact: boolean; whatsappOptIn: boolean; flags: string[];
  /** Consent evidence: an opt-out suppresses every rep and channel (Zuant's consent-as-gate bar). */
  optOut?: { at: string; by: string; evidence: string } | null;
  /** Where each field's value came from, and whether a human confirmed it (iCapture: suggested ≠ verified). */
  fieldSources?: Record<string, { source: "card" | "voice" | "rep" | "research"; verified: boolean; at: string; by?: string }>;
}

export interface Account {
  id: string; name: string | null; companyDomain: string | null; website: string | null; gstin: string | null;
  landlines: string[]; city: string | null; category: Category; categoryEvidence: string[];
  ownerId: string | null; coOwners: string[]; tier: Tier | null; scoreReasons: string[];
  estAnnualInr: { low: number; high: number; working: string } | null;
  doNotQuote: boolean; isEu: boolean; openConflict: boolean; conflictNote?: string | null;
  lastSentAt: string | null; notes: string[];
  /** Last time the buyer answered (logged by a rep); stops nudges and lifts snoozes. */
  lastReplyAt?: string | null;
  /** Web/GST research, kept apart from card facts; a draft may use one only after a rep confirms it. */
  research?: { id: string; fact: string; source: string; fetchedAt: string; confirmedBy?: string | null }[];
}

export interface Commitment {
  id: string; accountId: string; contactId: string | null; promisedBy: string;
  kind: "sample" | "quote" | "call" | "visit" | "documents" | "meeting" | "other";
  what: string; due: string | null; dueWindow: { from: string; to: string } | null; dueRule: string;
  sourceSnippet: string; status: "open" | "done" | "cancelled" | "waived"; evidence?: string | null;
  createdAt: string; remindedAt?: string[];
  /** Hidden from today's lists until this date, or until the buyer replies (Linear: whichever comes first). */
  snoozedUntil?: string | null;
}

export interface MergeProposal { id: string; level: "person" | "company"; incomingId: string; targetId: string; score: number; evidence: string[]; against: string[]; status: "open" | "merged" | "kept_apart"; decidedBy?: string }

export interface OutboxItem {
  id: string; accountId: string; contactId: string; channel: "email" | "whatsapp"; to: string;
  subject?: string; body: string; attachments: string[]; groundedFacts: string[]; draftedFor: string;
  status: "draft" | "approved" | "sent" | "blocked" | "rejected" | "expired"; blocks: string[]; approvers: string[];
  approvals: { by: string; at: string }[]; sentAt?: string | null; idempotencyKey: string; createdAt: string;
  sessionId?: string; // eve session that drafted it (where its approval request lives)
  approvalReasons?: string[]; // why each approver is required (from the send policy)
  /** Who turned it down and why (Zoho: approve / reject; Salesforce: expiry cancels, never sends). */
  rejections?: { by: string; at: string; reason: string }[];
  /** Human edits before approval, with the text before and after. */
  edits?: { by: string; at: string; before: string; after: string }[];
  /** Promises this message keeps; sending it closes them with the message as evidence. */
  fulfils?: string[];
}

export interface LedgerEntry { at: string; actor: string; action: string; subject: string; detail: string }

export interface Book {
  captures: Capture[]; contacts: Contact[]; accounts: Account[]; commitments: Commitment[];
  proposals: MergeProposal[]; outbox: OutboxItem[]; suppliers: { name: string; contact: string; offers: string; capturedBy: string }[];
  intel: { about: string; note: string; capturedBy: string; at: string }[]; ledger: LedgerEntry[];
  counters: Record<string, number>;
  /** Every push to an outside system, kept (Popl's sync logs): never silently lossy. */
  syncLog?: SyncEntry[];
}

export interface SyncEntry { at: string; integration: "sheets" | "calendar" | "telegram" | "email"; ok: boolean; detail: string; actor?: string }

const empty = (): Book => ({ captures: [], contacts: [], accounts: [], commitments: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {}, syncLog: [] });

export function storePath(): string {
  return resolve(process.env.EXPO_STORE ?? "data/runtime/book.json");
}

export function load(): Book {
  const p = storePath();
  if (!existsSync(p)) return empty();
  return { ...empty(), ...JSON.parse(readFileSync(p, "utf8")) } as Book;
}

export function save(b: Book): void {
  const p = storePath();
  mkdirSync(dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(b, null, 2));
  renameSync(tmp, p);
}

/** Load → mutate → save, returning the callback's result. */
export function tx<T>(fn: (b: Book) => T): T {
  const b = load();
  const r = fn(b);
  save(b);
  return r;
}

export function nextId(b: Book, prefix: string): string {
  b.counters[prefix] = (b.counters[prefix] ?? 0) + 1;
  return `${prefix}_${String(b.counters[prefix]).padStart(3, "0")}`;
}

/** Redact personal identifiers in audit text (know-how from the voice agent's compliance.py). */
export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (e) => `${e[0]}***@${e.split("@")[1]}`)
    .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g, "[GSTIN]")
    .replace(/(?<!\d)(\+?91[\s-]?)?([6-9]\d{4})[\s-]?\d{5}(?!\d)/g, (_m, cc: string | undefined, head: string) => `${cc ?? ""}${head} XXXXX`);
}

export function log(b: Book, actor: string, action: string, subject: string, detail: string, at = new Date().toISOString()): void {
  b.ledger.push({ at, actor, action, subject, detail: redact(detail) });
}

export function reset(): void { save(empty()); }
