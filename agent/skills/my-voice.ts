// One skill, resolved per caller: the writing voice of whoever is talking to the
// agent (Telegram/web identity → salesperson). Replaces four static voice files,
// and a rep can never accidentally load a colleague's signature.
import { defineDynamic, defineSkill } from "eve/skills";
import { repFromPrincipal } from "../lib/team.ts";
import { VOICES } from "../lib/voices.ts";

export default defineDynamic((ctx) => {
  const rep = repFromPrincipal(ctx.session.auth.current ?? null);
  const v = rep ? VOICES[rep] : undefined;
  if (!v) return null;
  return defineSkill({
    description: `How ${v.name} writes (sign-off, tone, language rules, example lines). Load before drafting any message that ${v.name.split(" ")[0]} will send.`,
    content: `# Writing as ${v.name} (${v.role})

${v.style}

**Sign-off:** ${v.signoff}

**Language:** ${v.language}

**Example lines in this voice**
${v.examples.map((e) => `- ${e}`).join("\n")}

**Never:** ${v.never}`,
  });
});
