// Tells the model WHO it is talking to (resolved from the channel identity), so
// "the sender owns the card" is something the model knows, not only the tools.
import { defineDynamic, defineInstructions } from "eve/instructions";
import { repFromPrincipal, TEAM } from "../lib/team.ts";

export default defineDynamic((ctx) => {
  const rep = repFromPrincipal(ctx.session.auth.current ?? null);
  if (!rep) return defineInstructions({ content: "The current speaker is not linked to a salesperson. Do not record captures; ask them to contact Neha." });
  const p = TEAM[rep];
  return defineInstructions({
    content: `You are talking to **${p.name}** (${p.role}, id "${rep}"). Cards, notes and voice notes in this chat were captured by ${p.name.split(" ")[0]}; they own any new contact. Never ask who sent them. ${rep === "neha" ? "As sales head, Neha settles conflicts and co-approves big, priced and export messages." : `${p.name.split(" ")[0]} approves messages to their own leads only.`}`,
  });
});
