import { defineSchedule } from "eve/schedules";
import telegram from "../channels/telegram";
import { telegramChatIds } from "../lib/schedule_targets.ts";
import { tx } from "../lib/store.ts";
import { dueSoon, overdue, decayed, todayIst, effectiveDue } from "../lib/commitments.ts";
import { repName } from "../lib/team.ts";
import { expireDrafts, DRAFT_EXPIRY_HOURS, recordSyncEvent } from "../lib/lifecycle.ts";

// Hourly during the working day: reminders 2 days before each promise,
// escalation of overdue promises to Neha, decay checks on day 3/7/10.
// Each reminder fires once (recorded on the commitment), so reruns are safe.
export default defineSchedule({
  cron: "15 9-19 * * 1-6",
  timezone: "Asia/Kolkata",
  async run({ to, waitUntil, appAuth }) {
    const now = new Date().toISOString();
    const today = todayIst(now);
    const chats = telegramChatIds();
    const msgs: { rep: string; text: string }[] = tx((b) => {
      const out: { rep: string; text: string }[] = [];
      const name = (id: string) => b.accounts.find((a) => a.id === id)?.name ?? id;
      // Drafts nobody approved in time are cancelled, never sent; the drafter hears about it.
      for (const o of expireDrafts(b, now)) {
        out.push({ rep: o.draftedFor, text: `Your draft to ${name(o.accountId)} (${o.id}) waited ${DRAFT_EXPIRY_HOURS} h without approval, so it was cancelled, not sent. Redraft if it is still wanted.` });
      }
      for (const c of dueSoon(b, now)) {
        const key = `due-soon:${today}`;
        if (c.remindedAt?.includes(key)) continue;
        (c.remindedAt ??= []).push(key);
        out.push({ rep: c.promisedBy, text: `Reminder: you promised ${name(c.accountId)} "${c.what}" by ${effectiveDue(c)}. Is it on track? If not, let's tell the buyer before the date.` });
      }
      for (const c of overdue(b, now)) {
        const key = `overdue:${today}`;
        if (c.remindedAt?.includes(key)) continue;
        (c.remindedAt ??= []).push(key);
        out.push({ rep: c.promisedBy, text: `Overdue: "${c.what}" for ${name(c.accountId)} was due ${effectiveDue(c)}.` });
        out.push({ rep: "neha", text: `Escalation: ${repName(c.promisedBy)}'s promise "${c.what}" to ${name(c.accountId)} is overdue (due ${effectiveDue(c)}).` });
      }
      for (const d of decayed(b, now)) {
        const key = `decay-${d.checkpoint}`;
        if (d.account.notes.includes(key)) continue;
        d.account.notes.push(key);
        const owner = d.account.ownerId ?? "neha";
        out.push({ rep: owner, text: `${d.account.name} (${d.account.tier}) has had no message for ${d.daysSilent} days since the fair. Draft a follow-up?` });
        if (d.checkpoint >= 7) out.push({ rep: "neha", text: `Going cold: ${d.account.name} (${d.account.tier}, owner ${repName(owner)}), ${d.daysSilent} days silent.${d.checkpoint >= 10 ? " Reassign or drop?" : ""}` });
      }
      return out;
    });
    for (const m of msgs) {
      const chatId = chats[m.rep as keyof typeof chats];
      if (chatId) waitUntil(to(telegram, { chatId }).send(m.text, { auth: appAuth })
        .then(() => tx((b) => recordSyncEvent(b, { integration: "telegram", ok: true, actor: "schedule", detail: `reminder to ${m.rep}: ${m.text.slice(0, 80)}` })))
        .catch((e: Error) => tx((b) => recordSyncEvent(b, { integration: "telegram", ok: false, actor: "schedule", detail: `reminder to ${m.rep} failed: ${e.message}` }))));
      else tx((b) => recordSyncEvent(b, { integration: "telegram", ok: false, actor: "schedule", detail: `no Telegram chat linked for ${m.rep}; reminder not delivered: ${m.text.slice(0, 80)}` }));
    }
  },
});
