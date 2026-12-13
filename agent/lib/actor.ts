import { repFromPrincipal, type RepId } from "./team.ts";

/** The salesperson behind the current turn (sender = owner candidate). */
export function actorOf(ctx: { session: { auth: { current?: { principalId: string; authenticator?: string } | null } } }): RepId {
  const rep = repFromPrincipal(ctx.session.auth.current ?? null);
  if (!rep) throw new Error("This chat is not linked to a salesperson. Ask the admin to add your Telegram/Slack id to the team list.");
  return rep;
}
