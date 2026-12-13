import { REP_IDS, type RepId } from "./team.ts";

/** Private-chat id of each rep on Telegram (equals their user id). */
export function telegramChatIds(): Partial<Record<RepId, string>> {
  const out: Partial<Record<RepId, string>> = {};
  for (const pair of (process.env.TEAM_TELEGRAM_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    const [rep, id] = pair.split(":");
    if (rep && id && (REP_IDS as string[]).includes(rep)) out[rep as RepId] = id;
  }
  return out;
}
