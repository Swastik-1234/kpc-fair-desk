import { defineSchedule } from "eve/schedules";
import telegram from "../channels/telegram";
import { telegramChatIds } from "../lib/schedule_targets.ts";
import { load } from "../lib/store.ts";
import { digest } from "../lib/views.ts";
import { bridge, bridgeConfigured, sheetRows } from "../lib/google_bridge.ts";

// 09:00 IST: each rep gets their own digest; Neha also sees conflicts and
// escalations. Skips anyone with nothing to report (no empty pings).
export default defineSchedule({
  cron: "0 9 * * *",
  timezone: "Asia/Kolkata",
  async run({ to, waitUntil, appAuth }) {
    const now = new Date().toISOString();
    const b = load();
    // Keep Neha's Google Sheet mirror fresh before the team starts the day (no-op without the bridge).
    if (bridgeConfigured()) waitUntil(bridge("syncLeads", sheetRows(b)).then(() => undefined, () => undefined));
    for (const [rep, chatId] of Object.entries(telegramChatIds())) {
      const d = digest(b, rep, now);
      const items = d.overdue.length + d.dueSoon.length + d.goingCold.length + d.awaitingApproval.length + d.conflicts.length + d.openQuestions.length;
      if (!items) continue;
      waitUntil(to(telegram, { chatId }).send(`[digest] Morning digest for ${rep}. Use lead_book view=digest forRep=${rep}.`, { auth: appAuth }));
    }
  },
});
