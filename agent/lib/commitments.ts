// Promise tracking: due-soon reminders, decay checks, overdue escalation,
// and cross-rep conflicts on one account. Pure functions over the book.

import type { Account, Book, Commitment } from "./store.ts";
import { daysBetween, istDate } from "./dates.ts";

export function todayIst(nowIso: string): string {
  const a = istDate(nowIso);
  return `${a.y}-${String(a.m).padStart(2, "0")}-${String(a.d).padStart(2, "0")}`;
}

export function effectiveDue(c: Commitment): string | null {
  return c.due ?? c.dueWindow?.to ?? null;
}

export function dueSoon(b: Book, nowIso: string, withinDays = 2): Commitment[] {
  const t = todayIst(nowIso);
  return b.commitments.filter((c) => {
    const d = effectiveDue(c);
    if (c.status !== "open" || !d || (c.snoozedUntil && c.snoozedUntil > t)) return false;
    const left = daysBetween(t, d);
    return left >= 0 && left <= withinDays;
  });
}

export function overdue(b: Book, nowIso: string): Commitment[] {
  const t = todayIst(nowIso);
  return b.commitments.filter((c) => c.status === "open" && !(c.snoozedUntil && c.snoozedUntil > t) && effectiveDue(c) !== null && daysBetween(t, effectiveDue(c)!) < 0);
}

/** Accounts with no outbound message N days after first capture (decay checkpoints 3/7/10). */
export function decayed(b: Book, nowIso: string, checkpoints = [3, 7, 10]): { account: Account; daysSilent: number; checkpoint: number }[] {
  const t = todayIst(nowIso);
  const out: { account: Account; daysSilent: number; checkpoint: number }[] = [];
  for (const a of b.accounts) {
    if (a.lastSentAt || a.lastReplyAt || a.tier === "NOT_A_LEAD" || a.tier === null) continue;
    if (b.contacts.some((c) => c.accountId === a.id) && b.contacts.filter((c) => c.accountId === a.id).every((c) => c.doNotContact)) continue;
    const caps = b.captures.filter((c) => c.accountId === a.id).map((c) => c.capturedAt).sort();
    if (!caps.length) continue;
    const silent = daysBetween(todayIst(caps[0]!), t);
    const cp = [...checkpoints].reverse().find((x) => silent >= x);
    if (cp !== undefined) out.push({ account: a, daysSilent: silent, checkpoint: cp });
  }
  return out;
}

/** Two or more reps hold open commitments (or captures) on the same account. */
export function conflicts(b: Book): { account: Account; reps: string[]; commitments: Commitment[] }[] {
  const res: { account: Account; reps: string[]; commitments: Commitment[] }[] = [];
  for (const a of b.accounts) {
    const cs = b.commitments.filter((c) => c.accountId === a.id && c.status === "open");
    const reps = new Set<string>([...cs.map((c) => c.promisedBy), ...b.captures.filter((c) => c.accountId === a.id).map((c) => c.capturedBy)]);
    if (reps.size > 1) res.push({ account: a, reps: [...reps], commitments: cs });
  }
  return res;
}

export function sameCommitment(x: Pick<Commitment, "accountId" | "promisedBy" | "kind" | "what">, y: Pick<Commitment, "accountId" | "promisedBy" | "kind" | "what">): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return x.accountId === y.accountId && x.promisedBy === y.promisedBy && x.kind === y.kind && norm(x.what) === norm(y.what);
}
