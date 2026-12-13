// Read models over the book: policy input, account cards, digests.

import { jaroWinkler } from "./names.ts";
import type { AccountState } from "./policy.ts";
import type { Book } from "./store.ts";
import { conflicts, decayed, dueSoon, overdue, effectiveDue, todayIst } from "./commitments.ts";
import { formatInr } from "./score.ts";
import { repName } from "./team.ts";
import { leadStage } from "./lifecycle.ts";

export function accountState(b: Book, accountId: string, contactId: string): AccountState {
  const a = b.accounts.find((x) => x.id === accountId);
  if (!a) throw new Error(`no account ${accountId}`);
  const c = b.contacts.find((x) => x.id === contactId);
  const channels: string[] = [];
  if (c?.emails.length) channels.push("email");
  if (c?.mobiles.length) channels.push("whatsapp");
  return {
    ownerId: a.ownerId ?? "neha", coOwners: a.coOwners, category: a.category, tier: a.tier ?? "COLD",
    estAnnualHighInr: a.estAnnualInr?.high ?? null, doNotQuote: a.doNotQuote, doNotContact: !!c?.doNotContact,
    openConflict: a.openConflict || b.proposals.some((p) => p.status === "open" && (p.incomingId === accountId || p.targetId === accountId || p.incomingId === contactId || p.targetId === contactId)),
    isEu: a.isEu, lastSentAt: a.lastSentAt, whatsappOptIn: !!c?.whatsappOptIn, contactVerifiedChannels: channels,
  };
}

export function accountCard(b: Book, accountId: string) {
  const a = b.accounts.find((x) => x.id === accountId);
  if (!a) throw new Error(`no account ${accountId}`);
  return {
    stage: leadStage(b, a.id),
    account: { ...a, owner: repName(a.ownerId), value: a.estAnnualInr ? `${formatInr(a.estAnnualInr.low)}–${formatInr(a.estAnnualInr.high)}/yr` : null },
    contacts: b.contacts.filter((c) => c.accountId === a.id),
    commitments: b.commitments.filter((c) => c.accountId === a.id),
    outbox: b.outbox.filter((o) => o.accountId === a.id).map(({ body, ...o }) => ({ ...o, preview: body.slice(0, 160) })),
    proposals: b.proposals.filter((p) => p.status === "open" && [p.incomingId, p.targetId].some((id) => id === a.id || b.contacts.some((c) => c.id === id && c.accountId === a.id))),
  };
}

/** Spelling-blind key for names heard by speech-to-text: Sophia≈Sofia, Krishnaan≈Krishnan, Vikaram≈Vikram. */
export function soundKey(word: string): string {
  return word.toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "")
    .replace(/ph/g, "f").replace(/(?<=.)[aeiouy]+/g, "").replace(/w/g, "v").replace(/z/g, "s").replace(/q/g, "k").replace(/c(?=[^h])/g, "k").replace(/(.)\1+/g, "$1");
}

export function findAccounts(b: Book, query: string) {
  const q = query.toLowerCase().trim();
  const fields = (a: Book["accounts"][number]) => [a.name, a.companyDomain, a.city, ...b.contacts.filter((c) => c.accountId === a.id).flatMap((c) => [c.name, ...c.emails, ...c.mobiles])].filter((v): v is string => !!v);
  const exact = b.accounts.filter((a) => fields(a).some((v) => v.toLowerCase().includes(q)));
  const out = (list: Book["accounts"], match: string) => list.map((a) => ({ id: a.id, name: a.name, people: b.contacts.filter((c) => c.accountId === a.id).map((c) => c.name).filter(Boolean), tier: a.tier, owner: repName(a.ownerId), category: a.category, match }));
  if (exact.length) return out(exact, "exact");
  // Nothing exact: names often arrive misspelt from a voice note. Compare word by word on a
  // spelling-blind key, then by Jaro-Winkler; report it as "sounds like" so the agent can say so.
  const qWords = q.split(/[^a-z0-9]+/i).filter((w) => w.length >= 3);
  if (!qWords.length) return [];
  const scored = b.accounts.map((a) => {
    const words = fields(a).flatMap((v) => v.split(/[^a-z0-9]+/i)).filter((w) => w.length >= 3);
    let best = 0;
    for (const qw of qWords) for (const w of words) {
      const sk = soundKey(qw) === soundKey(w) && soundKey(qw).length >= 2 ? 0.97 : 0;
      best = Math.max(best, sk, jaroWinkler(qw.toLowerCase(), w.toLowerCase()));
    }
    return { a, best };
  }).filter((x) => x.best >= 0.88).sort((x, y) => y.best - x.best);
  return out(scored.map((x) => x.a), "sounds like (spelling differs; say which record you took)");
}

export function digest(b: Book, rep: string | null, nowIso: string) {
  const owner = (accountId: string) => b.accounts.find((a) => a.id === accountId)?.ownerId ?? null;
  // A promise belongs to whoever made it AND whoever now owns the account (ownership can move
  // when Neha settles a conflict). Overdue ones also go to the sales head: that is the escalation.
  const mine = (c: { promisedBy: string; accountId: string }) => !rep || c.promisedBy === rep || owner(c.accountId) === rep;
  const mineOrEscalated = (c: { promisedBy: string; accountId: string }) => mine(c) || rep === "neha";
  const today = todayIst(nowIso);
  const acctName = (id: string) => b.accounts.find((a) => a.id === id)?.name ?? id;
  return {
    date: today,
    for: rep ? repName(rep) : "whole team",
    dueSoon: dueSoon(b, nowIso).filter(mine).map((c) => `${acctName(c.accountId)}: ${c.what} — due ${effectiveDue(c)} (${repName(c.promisedBy)})`),
    overdue: overdue(b, nowIso).filter(mineOrEscalated).map((c) => `${acctName(c.accountId)}: ${c.what} — was due ${effectiveDue(c)} (${repName(c.promisedBy)})`),
    goingCold: decayed(b, nowIso).filter((d) => !rep || d.account.ownerId === rep).map((d) => `${d.account.name} (${d.account.tier}): no message yet, ${d.daysSilent} days since we met them`),
    conflicts: rep && rep !== "neha" ? [] : conflicts(b).filter((c) => c.account.openConflict).map((c) => `${c.account.name}: ${c.reps.map(repName).join(" & ")} — ${c.account.conflictNote ?? ""}`),
    awaitingApproval: b.outbox.filter((o) => o.status === "draft" && (!rep || o.approvers.includes(rep)) && !o.approvals.some((a) => a.by === rep)).map((o) => `${o.id}: ${o.channel} to ${acctName(o.accountId)}`),
    openQuestions: b.proposals.filter((p) => p.status === "open").map((p) => `${p.id}: possible duplicate (${p.level}) ${p.incomingId} ~ ${p.targetId}`),
  };
}
