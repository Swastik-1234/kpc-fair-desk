import { defaultTelegramAuth, telegramChannel } from "eve/channels/telegram";
import { repFromPrincipal } from "../lib/team.ts";

// One team bot. Only the four salespeople (TEAM_TELEGRAM_IDS) can use it, in
// private chats. The sender of a card becomes its owner candidate.
// Note (spike finding, eve 1.11): Telegram *voice messages* are not forwarded
// by this channel (only photos and documents). Reps send audio "as file", or
// use the eve web channel, which accepts audio uploads.
export default telegramChannel({
  botUsername: process.env.TELEGRAM_BOT_USERNAME,
  uploadPolicy: { allowedMediaTypes: ["image/*", "audio/*", "application/pdf", "application/octet-stream"], maxBytes: 20 * 1024 * 1024 },
  onMessage(_ctx, message) {
    if (message.chat.type !== "private") return null;
    const auth = defaultTelegramAuth(message);
    if (!auth || !repFromPrincipal(auth)) return null;
    return { auth };
  },
});
