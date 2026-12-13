// Integrity invariants, checked independently of the code that produced the
// data (defense in depth). Used by the `integrity` hook after every relevant
// tool call, and by the tests. Each returns human-readable violations.
//
// Answers the brief's "how do you check that the agent extracted the right
// phone number, and never mixed up two people?" at runtime, not only in evals.

import type { Book } from "./store.ts";
import { compareNames } from "./names.ts";

/** A phone that was ever recorded as partial must never appear as a completed number for that contact. */
export function phoneInvariants(b: Book): string[] {
  const v: string[] = [];
  for (const c of b.contacts) {
    for (const m of c.maskedPhones) {
      const visible = m.replace(/[^0-9X]/gi, "").slice(-10);
      for (const full of c.mobiles) {
        const f = full.replace(/\D/g, "").slice(-10);
        // A completed mobile is fine only if a rep confirmed it (ledger) and it agrees with every visible digit.
        const agrees = visible.length === 10 && [...visible].every((ch, i) => /x/i.test(ch) || ch === f[i]);
        const confirmed = b.ledger.some((l) => l.action === "update_contact" && l.subject === c.id);
        if (!confirmed) v.push(`contact ${c.id}: completed mobile ${full} exists alongside masked ${m} without a rep confirmation`);
        else if (!agrees) v.push(`contact ${c.id}: confirmed mobile ${full} contradicts visible digits ${m}`);
      }
    }
  }
  return v;
}

/** No contact may hold captures whose printed names name two different people. */
export function mergeInvariants(b: Book): string[] {
  const v: string[] = [];
  for (const c of b.contacts) {
    const names = c.captureIds.map((id) => b.captures.find((x) => x.id === id)?.fields.name?.value).filter((x): x is string => !!x);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const agree = compareNames(names[i], names[j]);
      if (agree === "different" || agree === "conflict") v.push(`contact ${c.id}: merged captures name different people ("${names[i]}" vs "${names[j]}")`);
    }
    const merged = b.ledger.filter((l) => l.action === "commit_capture" && l.detail.includes(`merged into ${c.id}`));
    for (const m of merged) if (!/on (mobile|email) /.test(m.detail) && !b.proposals.some((p) => p.status === "merged" && (p.targetId === c.id || p.incomingId === c.id))) {
      v.push(`contact ${c.id}: merge without a hard key or a human decision (${m.detail.slice(0, 80)})`);
    }
  }
  return v;
}

/** Every sent message has all its required approvals, recorded before it was sent. */
export function sendInvariants(b: Book): string[] {
  const v: string[] = [];
  for (const o of b.outbox.filter((x) => x.status === "sent")) {
    const missing = o.approvers.filter((a) => !o.approvals.some((x) => x.by === a));
    if (missing.length) v.push(`outbox ${o.id}: sent without approval from ${missing.join(", ")}`);
    if (o.blocks.length) v.push(`outbox ${o.id}: sent although policy blocked it (${o.blocks[0]})`);
    if (o.sentAt && o.approvals.some((a) => a.at > o.sentAt!)) v.push(`outbox ${o.id}: an approval is dated after the send`);
    const who = b.contacts.find((c) => c.id === o.contactId);
    if (who?.optOut && o.sentAt && o.sentAt > who.optOut.at) v.push(`outbox ${o.id}: sent to ${who.id} after they opted out`);
  }
  return v;
}

export function allInvariants(b: Book): { phone: string[]; merge: string[]; send: string[] } {
  return { phone: phoneInvariants(b), merge: mergeInvariants(b), send: sendInvariants(b) };
}
