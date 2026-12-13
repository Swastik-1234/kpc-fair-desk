// Who is who. Every channel identity (Telegram user, Slack user, dev header)
// maps to one salesperson id. Ownership and approval rules use these ids.

export const TEAM = {
  neha: { name: "Neha Bansal", role: "Sales Head", languages: ["Hindi", "English"] },
  anil: { name: "Anil Patel", role: "Senior Sales Engineer", languages: ["Gujarati", "Hindi", "English"] },
  deepak: { name: "Deepak Iyer", role: "Sales Engineer (South)", languages: ["Tamil", "English", "Hindi"] },
  ravi: { name: "Ravi Solanki", role: "Sales Engineer (North)", languages: ["Hindi", "English"] },
} as const;
export type RepId = keyof typeof TEAM;
export const REP_IDS = Object.keys(TEAM) as RepId[];

/** "neha:111111,anil:222222" → Map("telegram:111111" → "neha") */
function parseMap(env: string | undefined, prefix: string): Map<string, RepId> {
  const m = new Map<string, RepId>();
  for (const pair of (env ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    const [rep, id] = pair.split(":");
    if (rep && id && rep in TEAM) m.set(`${prefix}${id}`, rep as RepId);
  }
  return m;
}

export function repFromPrincipal(p: { principalId: string; authenticator?: string } | null | undefined): RepId | null {
  if (!p) return null;
  if (p.principalId.startsWith("rep:")) {
    const r = p.principalId.slice(4);
    return r in TEAM ? (r as RepId) : null;
  }
  const tg = parseMap(process.env.TEAM_TELEGRAM_IDS, "telegram:").get(p.principalId);
  if (tg) return tg;
  // Slack principal ids look like "slack:T…:U…"; config lists "neha:U…".
  const slackUser = p.principalId.split(":").pop() ?? "";
  const sl = parseMap(process.env.TEAM_SLACK_IDS, "").get(slackUser);
  if (sl) return sl;
  if (p.principalId === "local-dev" || p.principalId.startsWith("local")) return (process.env.EXPO_DEV_REP as RepId | undefined) ?? "neha";
  return null;
}

export function repName(id: string | null | undefined): string {
  return id && id in TEAM ? TEAM[id as RepId].name : id ?? "unknown";
}
