// Lifecycles the par bar asks for, as pure functions over the book.
// Draft:   draft → approved → sent, with rejected / expired / blocked exits (Salesforce review-before-send).
// Promise: open → kept (needs evidence) | waived (needs a reason) | cancelled; snooze lifts on date or reply.
// Lead:    new → attempting → connected → qualified, or disqualified (HubSpot lead stages, moved by activity, never by hand).
// Every change writes the ledger, so the desk and the audit page show who did what and why.

import type { Book, Commitment, OutboxItem, SyncEntry } from "./store.ts";
import { log } from "./store.ts";
import { todayIst, effectiveDue } from "./commitments.ts";
import { daysBetween } from "./dates.ts";

export const DRAFT_EXPIRY_HOURS = 72;

export type LeadStage = "new" | "attempting" | "connected" | "qualified" | "disqualified";
export const STAGE_LABEL: Record<LeadStage, string> = { new: "New", attempting: "Attempting", connected: "Connected", qualified: "Meeting booked", disqualified: "Not a lead" };

/** Stage is derived from what happened (sends, replies, bookings), so nobody has to remember to move it. */
export function leadStage(b: Book, accountId: string): { stage: LeadStage; because: string } {
  const a = b.accounts.find((x) => x.id === accountId);
  if (!a) return { stage: "new", because: "unknown account" };
  if (a.tier === "NOT_A_LEAD" || ["supplier", "competitor", "competitor_channel", "service_provider"].includes(a.category)) return { stage: "disqualified", because: `${a.category.replace(/_/g, " ")}, not a buyer` };
  const people = b.contacts.filter((c) => c.accountId === a.id);
  if (people.length && people.every((c) => c.doNotContact)) return { stage: "disqualified", because: "every contact opted out" };
  const booked = b.ledger.filter((l) => l.action === "book_meeting" && l.subject === a.id).at(-1);
  if (booked) return { stage: "qualified", because: `meeting booked ${booked.at.slice(0, 10)}` };
  if (a.lastReplyAt) return { stage: "connected", because: `buyer replied ${a.lastReplyAt.slice(0, 10)}` };
  const sent = b.outbox.filter((o) => o.accountId === a.id && o.status === "sent").sort((x, y) => (x.sentAt ?? "").localeCompare(y.sentAt ?? "")).at(-1);
  if (sent) return { stage: "attempting", because: `first message sent ${sent.sentAt?.slice(0, 10)}` };
  return { stage: "new", because: "no message yet" };
}

/** Drafts nobody approved within the window are cancelled, never sent (Salesforce's safer expiry option). */
export function expireDrafts(b: Book, nowIso: string, hours = DRAFT_EXPIRY_HOURS): OutboxItem[] {
  const cutoff = Date.parse(nowIso) - hours * 3_600_000;
  const out: OutboxItem[] = [];
  for (const o of b.outbox) {
    if (o.status !== "draft" || Date.parse(o.createdAt) > cutoff) continue;
    o.status = "expired";
    log(b, "system", "draft_expired", o.id, `not approved within ${hours} h; cancelled, not sent`, nowIso);
    out.push(o);
  }
  return out;
}

export function draftExpiresAt(o: Pick<OutboxItem, "createdAt">, hours = DRAFT_EXPIRY_HOURS): string {
  return new Date(Date.parse(o.createdAt) + hours * 3_600_000).toISOString();
}

export function rejectDraft(b: Book, outboxId: string, by: string, reason: string, nowIso = new Date().toISOString()): OutboxItem {
  const o = b.outbox.find((x) => x.id === outboxId);
  if (!o) throw new Error(`no draft ${outboxId}`);
  if (o.status === "sent") throw new Error("already sent; it cannot be rejected");
  if (o.status === "rejected") return o;
  o.status = "rejected";
  (o.rejections ??= []).push({ by, at: nowIso, reason: reason || "no reason given" });
  log(b, by, "reject", o.id, reason || "rejected");
  return o;
}

/** A human edit keeps the text before and after; earlier approvals no longer apply to the new text. */
export function editDraft(b: Book, outboxId: string, by: string, body: string, subject: string | undefined, nowIso = new Date().toISOString()): OutboxItem {
  const o = b.outbox.find((x) => x.id === outboxId);
  if (!o) throw new Error(`no draft ${outboxId}`);
  if (o.status !== "draft") throw new Error(`only an unsent draft can be edited (this one is ${o.status})`);
  if (body.trim() === o.body.trim() && (subject ?? o.subject) === o.subject) return o;
  (o.edits ??= []).push({ by, at: nowIso, before: o.body, after: body });
  o.body = body; if (subject !== undefined) o.subject = subject;
  o.approvals = [];
  log(b, by, "edit_draft", o.id, `edited (${o.body.length} chars); approvals reset`);
  return o;
}

/** Close promises with evidence: a sent message or a booked meeting. Only promises on the same account. */
export function keepPromises(b: Book, ids: string[], accountId: string, evidence: string, by: string): Commitment[] {
  const done: Commitment[] = [];
  for (const id of ids) {
    const c = b.commitments.find((x) => x.id === id && x.accountId === accountId && x.status === "open");
    if (!c) continue;
    c.status = "done"; c.evidence = evidence;
    log(b, by, "update_commitment", c.id, `done: ${evidence}`);
    done.push(c);
  }
  return done;
}

/** A booked call/visit/meeting keeps the matching open promise (the earliest one of that kind). */
export function keepByMeeting(b: Book, accountId: string, mode: "call" | "visit" | "meeting", evidence: string, by: string): Commitment | null {
  const kinds = mode === "visit" ? ["visit", "meeting"] : ["call", "meeting"];
  const c = b.commitments
    .filter((x) => x.accountId === accountId && x.status === "open" && kinds.includes(x.kind))
    .sort((x, y) => (effectiveDue(x) ?? "9").localeCompare(effectiveDue(y) ?? "9"))[0];
  return c ? keepPromises(b, [c.id], accountId, evidence, by)[0] ?? null : null;
}

/** The buyer answered: the stage moves to connected and snoozes on the account lift. */
export function recordReply(b: Book, accountId: string, by: string, summary: string, nowIso = new Date().toISOString()): { lifted: string[] } {
  const a = b.accounts.find((x) => x.id === accountId);
  if (!a) throw new Error(`no account ${accountId}`);
  a.lastReplyAt = nowIso;
  const lifted: string[] = [];
  for (const c of b.commitments) if (c.accountId === accountId && c.snoozedUntil) { c.snoozedUntil = null; lifted.push(c.id); }
  log(b, by, "reply", accountId, summary);
  return { lifted };
}

/** An objection ends follow-up for that person across every rep and channel; their open drafts are withdrawn. */
export function recordOptOut(b: Book, contactId: string, by: string, evidence: string, nowIso = new Date().toISOString()): { withdrawn: string[] } {
  const c = b.contacts.find((x) => x.id === contactId);
  if (!c) throw new Error(`no contact ${contactId}`);
  c.doNotContact = true; c.whatsappOptIn = false; c.optOut = { at: nowIso, by, evidence };
  const withdrawn: string[] = [];
  for (const o of b.outbox) if (o.contactId === contactId && (o.status === "draft" || o.status === "blocked")) {
    o.status = "rejected"; (o.rejections ??= []).push({ by, at: nowIso, reason: "contact opted out" }); withdrawn.push(o.id);
  }
  log(b, by, "opt_out", contactId, `${evidence}${withdrawn.length ? `; withdrew ${withdrawn.join(", ")}` : ""}`);
  return { withdrawn };
}

export function waivePromise(b: Book, id: string, by: string, reason: string): Commitment {
  const c = b.commitments.find((x) => x.id === id);
  if (!c) throw new Error(`no commitment ${id}`);
  if (!reason.trim()) throw new Error("waiving a promise needs a reason (e.g. 'buyer said no need')");
  c.status = "waived"; c.evidence = reason;
  log(b, by, "update_commitment", c.id, `waived: ${reason}`);
  return c;
}

export function snoozePromise(b: Book, id: string, by: string, until: string): Commitment {
  const c = b.commitments.find((x) => x.id === id);
  if (!c) throw new Error(`no commitment ${id}`);
  c.snoozedUntil = until;
  log(b, by, "snooze", c.id, `until ${until} or the buyer replies`);
  return c;
}

export type PromiseState = "overdue" | "today" | "upcoming" | "undated" | "snoozed" | "kept" | "waived" | "cancelled";
export function promiseState(c: Commitment, nowIso: string): PromiseState {
  if (c.status === "done") return "kept";
  if (c.status === "waived") return "waived";
  if (c.status === "cancelled") return "cancelled";
  const t = todayIst(nowIso);
  if (c.snoozedUntil && c.snoozedUntil > t) return "snoozed";
  const d = effectiveDue(c);
  if (!d) return "undated";
  const left = daysBetween(t, d);
  return left < 0 ? "overdue" : left === 0 ? "today" : "upcoming";
}

const SYNC_KEEP = 500;
export function recordSyncEvent(b: Book, e: Omit<SyncEntry, "at"> & { at?: string }): void {
  (b.syncLog ??= []).push({ at: e.at ?? new Date().toISOString(), integration: e.integration, ok: e.ok, detail: e.detail.slice(0, 300), actor: e.actor });
  if (b.syncLog.length > SYNC_KEEP) b.syncLog.splice(0, b.syncLog.length - SYNC_KEEP);
}

/** Speed-to-lead against the EXHIBITOR survey: 22% of exhibitors answer within 24–48 h; 62% of leads hear back within 5 days. */
export function speedToLead(b: Book) {
  const leads = b.accounts.filter((a) => a.tier === "HOT" || a.tier === "WARM");
  const rows = leads.map((a) => {
    const first = b.captures.filter((c) => c.accountId === a.id).map((c) => c.capturedAt).sort()[0];
    const sent = b.outbox.filter((o) => o.accountId === a.id && o.status === "sent" && o.sentAt).map((o) => o.sentAt!).sort()[0];
    const hours = first && sent ? (Date.parse(sent) - Date.parse(first)) / 3_600_000 : null;
    return { accountId: a.id, name: a.name, owner: a.ownerId, capturedAt: first ?? null, firstSentAt: sent ?? null, hours };
  });
  const n = rows.length;
  const within = (h: number) => rows.filter((r) => r.hours !== null && r.hours <= h).length;
  const pct = (k: number) => (n ? Math.round((100 * k) / n) : 0);
  const done = rows.filter((r) => r.hours !== null).map((r) => r.hours!).sort((x, y) => x - y);
  return {
    leads: n, within24h: within(24), within5d: within(120), pct24h: pct(within(24)), pct5d: pct(within(120)),
    medianHours: done.length ? Math.round(done[Math.floor(done.length / 2)]!) : null,
    benchmark: { pct48h: 22, pct5d: 62, source: "EXHIBITOR magazine lead survey (exhibitoronline.com, article 2208)" },
    rows,
  };
}

/** Promises kept / slipped / open per rep: the manager's accountability view. */
export function promisesByRep(b: Book, nowIso: string) {
  const reps = [...new Set(b.commitments.map((c) => c.promisedBy))];
  return reps.map((r) => {
    const mine = b.commitments.filter((c) => c.promisedBy === r);
    const st = mine.map((c) => promiseState(c, nowIso));
    const keptLate = mine.filter((c) => c.status === "done" && effectiveDue(c) && b.ledger.some((l) => l.subject === c.id && l.action === "update_commitment" && l.detail.startsWith("done") && todayIst(l.at) > effectiveDue(c)!)).length;
    return { rep: r, total: mine.length, kept: st.filter((s) => s === "kept").length, keptLate, overdue: st.filter((s) => s === "overdue").length, open: st.filter((s) => ["today", "upcoming", "undated", "snoozed"].includes(s)).length, waived: st.filter((s) => s === "waived").length };
  });
}

export function funnel(b: Book) {
  const m: Record<LeadStage, number> = { new: 0, attempting: 0, connected: 0, qualified: 0, disqualified: 0 };
  for (const a of b.accounts) m[leadStage(b, a.id).stage]++;
  return m;
}

/**
 * Possible duplicate promises: the same promise recorded twice (by two reps, or once in Hindi and once in
 * English). Same account, same kind, both open, due within 3 days of each other (or both undated).
 * Language-blind on purpose: it compares what the promise IS (kind, buyer, date), not its wording.
 * Only a flag: a person confirms, and the duplicate is waived with the other as the reason.
 */
export function possibleDuplicatePromises(b: Book): Record<string, string> {
  // An open promise is compared with every other open or already-kept one: a copy of a kept promise is
  // the worse case (the rep would chase something already done).
  const out: Record<string, string> = {};
  const open = b.commitments.filter((c) => c.status === "open");
  const pool = b.commitments.filter((c) => c.status === "open" || c.status === "done");
  for (const x of open) for (const y of pool) {
    if (x.id === y.id || x.accountId !== y.accountId || x.kind !== y.kind || x.kind === "other") continue;
    const dx = effectiveDue(x), dy = effectiveDue(y);
    const close = !dx && !dy ? true : dx && dy ? Math.abs(daysBetween(dx, dy)) <= 3 : false;
    if (!close) continue;
    // The later-recorded open one points at the earlier (or the kept) one.
    if (y.status === "done" || y.createdAt <= x.createdAt) { if (!out[x.id] && out[y.id] !== x.id) out[x.id] = y.id; }
  }
  return out;
}
