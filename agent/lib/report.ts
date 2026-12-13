// Post-fair analytics, computed from the lead book (no model involved).
// Answers the brief's "by Wednesday, Neha knows which 20 leads matter most,
// who owns each one, and what was promised", plus the post-fair report.

import type { Account, Book } from "./store.ts";
import { matchProducts, formatInr } from "./score.ts";
import { overdue, dueSoon, effectiveDue, todayIst } from "./commitments.ts";
import { SELLER } from "./facts.ts";
import { repName } from "./team.ts";
import { funnel, promisesByRep, speedToLead, STAGE_LABEL } from "./lifecycle.ts";

export const STALL_COST_INR = Number(process.env.STALL_COST_INR ?? 600000);

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-15" → "15 Dec"; adds the year when it isn't the current one ("30 Nov 2027"). */
export function shortDate(d: string, nowIso = new Date().toISOString()): string {
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  return `${day} ${MON[m - 1]}${y !== Number(nowIso.slice(0, 4)) ? ` ${y}` : ""}`;
}

const TIER_RANK: Record<string, number> = { HOT: 3, WARM: 2, COLD: 1, NOT_A_LEAD: 0 };
const points = (a: Account) => Number(a.scoreReasons.reduce((s, r) => s + (Number(r.match(/^([+-]\d+)/)?.[1] ?? 0)), 0));

export interface TopLead { rank: number; accountId: string; company: string | null; people: string[]; tier: string; points: number; owner: string; coOwners: string[]; value: string | null; promises: string[]; nextDue: string | null; status: string; why: string[] }

export function topLeads(b: Book, n = 20, nowIso = new Date().toISOString()): TopLead[] {
  const leads = b.accounts.filter((a) => a.tier && a.tier !== "NOT_A_LEAD");
  const ranked = leads.sort((x, y) => (TIER_RANK[y.tier!]! - TIER_RANK[x.tier!]!) || (points(y) - points(x)) || ((y.estAnnualInr?.high ?? 0) - (x.estAnnualInr?.high ?? 0)));
  const today = todayIst(nowIso);
  return ranked.slice(0, n).map((a, i) => {
    const open = b.commitments.filter((c) => c.accountId === a.id && c.status === "open");
    const due = open.map(effectiveDue).filter((d): d is string => !!d).sort()[0] ?? null;
    const sent = b.outbox.some((o) => o.accountId === a.id && o.status === "sent");
    // A slipped promise outranks "followed up": an email sent does not make a missed call OK.
    const status = a.openConflict ? "⚠ conflict: Neha to settle" : due && due < today ? (sent ? "followed up · promise overdue" : "promise overdue") : sent ? "followed up" : b.outbox.some((o) => o.accountId === a.id && o.status === "draft") ? "draft awaiting approval" : "not yet contacted";
    return {
      rank: i + 1, accountId: a.id, company: a.name ?? a.companyDomain, people: b.contacts.filter((c) => c.accountId === a.id).map((c) => c.name ?? "(no name)"),
      tier: a.tier!, points: points(a), owner: repName(a.ownerId), coOwners: a.coOwners.map(repName),
      value: a.estAnnualInr ? `${formatInr(a.estAnnualInr.low)}–${formatInr(a.estAnnualInr.high)}/yr` : null,
      promises: open.map((c) => `${repName(c.promisedBy).split(" ")[0]}: ${c.what}${c.due ? ` · by ${shortDate(c.due)}` : c.dueWindow ? ` · ${shortDate(c.dueWindow.from)}–${shortDate(c.dueWindow.to)}` : ""}`), nextDue: due, status, why: a.scoreReasons,
    };
  });
}

export function postFairReport(b: Book, nowIso = new Date().toISOString()) {
  const people = b.contacts.length, companies = b.accounts.length, cards = b.captures.length;
  const byCat = b.accounts.reduce<Record<string, number>>((m, a) => ((m[a.category] = (m[a.category] ?? 0) + 1), m), {});
  const byTier = b.accounts.reduce<Record<string, number>>((m, a) => ((m[a.tier ?? "unscored"] = (m[a.tier ?? "unscored"] ?? 0) + 1), m), {});
  const asks = b.captures.flatMap((c) => matchProducts([...(c.signals?.productAsks ?? []), c.note ?? ""]).filter((k, i, a) => a.indexOf(k) === i));
  const askCounts = asks.reduce<Record<string, number>>((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  const cities = b.accounts.reduce<Record<string, number>>((m, a) => (a.city ? ((m[a.city] = (m[a.city] ?? 0) + 1), m) : m), {});
  const hot = byTier.HOT ?? 0, warm = byTier.WARM ?? 0;
  const leadAccts = b.accounts.filter((a) => a.tier === "HOT" || a.tier === "WARM");
  const contacted = leadAccts.filter((a) => b.outbox.some((o) => o.accountId === a.id && o.status === "sent")).length;
  const noNote = b.captures.filter((c) => !c.note || !c.note.trim()).length;
  const vagueNote = b.captures.filter((c) => c.note && /interest|hot|good|ok|v\./i.test(c.note) && matchProducts([c.note]).length === 0).length;
  const masked = b.contacts.filter((c) => c.maskedPhones.length && !c.mobiles.length).length;
  const dupMerged = b.ledger.filter((l) => l.action === "commit_capture" && l.detail.includes("merged into")).length;
  const promisesOpen = b.commitments.filter((c) => c.status === "open").length;
  const promisesDone = b.commitments.filter((c) => c.status === "done").length;
  const od = overdue(b, nowIso), soon = dueSoon(b, nowIso);
  const lessons: string[] = [];
  const topAsk = Object.entries(askCounts).sort((x, y) => y[1] - x[1])[0];
  const label = (k: string) => SELLER.products.find((p) => p.key === k)?.label ?? k;
  if (topAsk) lessons.push(`Most asked: ${label(topAsk[0])} (${topAsk[1]} card${topAsk[1] === 1 ? "" : "s"}). Bring physical samples and a one-page spec sheet for it next time.`);
  if (cards && noNote / cards > 0.2) lessons.push(`${Math.round((100 * noNote) / cards)}% of cards had no note. Use a 3-word note habit at the stall: product · quantity · next step.`);
  if (vagueNote) lessons.push(`${vagueNote} note(s) showed interest without saying in what ("v. interested!!"). The same 3-word habit fixes this.`);
  if (masked) lessons.push(`${masked} card photo(s) had hidden digits. Photograph cards flat on the table, not in hand.`);
  if (dupMerged) lessons.push(`${dupMerged} buyer(s) were met by more than one rep. Agree at the stall who owns a visitor (first contact owns, others note "cc").`);
  const sp = speedToLead(b);
  if (sp.leads && sp.pct5d < 62) lessons.push(`Only ${sp.pct5d}% of HOT/WARM leads heard from us within 5 days (survey average 62%). Draft at the stall, approve the same evening.`);
  if ((byCat.competitor ?? 0) + (byCat.competitor_channel ?? 0) > 0) lessons.push(`Competitor channels visited and asked about pricing. Brief the stall team not to quote verbally.`);
  return {
    generatedAt: nowIso,
    captured: { cards, uniquePeople: people, uniqueCompanies: companies, duplicatesMerged: dupMerged, conflicts: b.accounts.filter((a) => a.openConflict).length },
    mix: { byCategory: byCat, byTier, topCities: Object.entries(cities).sort((x, y) => y[1] - x[1]).slice(0, 5) },
    productAsks: askCounts,
    followUp: { hotAndWarm: hot + warm, contacted, coveragePct: hot + warm ? Math.round((100 * contacted) / (hot + warm)) : 0, promisesOpen, promisesDone, overdue: od.length, dueIn2Days: soon.length },
    costs: { stallInr: STALL_COST_INR, perCard: cards ? Math.round(STALL_COST_INR / cards) : null, perQualifiedLead: hot + warm ? Math.round(STALL_COST_INR / (hot + warm)) : null, perHotLead: hot ? Math.round(STALL_COST_INR / hot) : null },
    competitorIntel: b.intel.map((i) => `${i.about} (met by ${repName(i.capturedBy)}): ${i.note}`),
    suppliers: b.suppliers.map((s) => `${s.name}: ${s.offers} (met by ${repName(s.capturedBy)})`),
    topLeads: topLeads(b, 20, nowIso),
    speed: (({ rows: _rows, ...s }) => s)(speedToLead(b)),
    byRep: promisesByRep(b, nowIso).map((r) => ({ ...r, name: repName(r.rep) })),
    funnel: funnel(b),
    lessons,
  };
}

export function reportMarkdown(r: ReturnType<typeof postFairReport>): string {
  const c = r.costs;
  return `# Post-fair report (generated ${r.generatedAt.slice(0, 10)})

**Captured:** ${r.captured.cards} card photos → ${r.captured.uniquePeople} people at ${r.captured.uniqueCompanies} companies (${r.captured.duplicatesMerged} duplicates merged, ${r.captured.conflicts} open conflicts).

**Who came:** ${Object.entries(r.mix.byCategory).map(([k, v]) => `${k} ${v}`).join(" · ")}
**Tiers:** ${Object.entries(r.mix.byTier).map(([k, v]) => `${k} ${v}`).join(" · ")}
**What they asked for:** ${Object.entries(r.productAsks).map(([k, v]) => `${k} ${v}`).join(" · ") || "no specific product asks recorded"}

**Follow-up:** ${r.followUp.contacted}/${r.followUp.hotAndWarm} HOT+WARM contacted (${r.followUp.coveragePct}%). Promises: ${r.followUp.promisesOpen} open, ${r.followUp.promisesDone} done, **${r.followUp.overdue} overdue**, ${r.followUp.dueIn2Days} due within 2 days.

**Speed to lead:** ${r.speed.within24h}/${r.speed.leads} HOT+WARM leads got a first message within 24 h (${r.speed.pct24h}%), ${r.speed.within5d} within 5 days (${r.speed.pct5d}%; exhibitor survey average ${r.speed.benchmark.pct5d}%).${r.speed.medianHours !== null ? ` Median ${r.speed.medianHours} h from card to first message.` : ""}

**Funnel:** ${(Object.keys(r.funnel) as (keyof typeof r.funnel)[]).map((k) => `${STAGE_LABEL[k]} ${r.funnel[k]}`).join(" → ")}

**Promises by rep:** ${r.byRep.map((x) => `${x.name} ${x.kept}/${x.total} kept${x.overdue ? `, **${x.overdue} overdue**` : ""}`).join(" · ") || "none yet"}

**Stall economics (₹${(c.stallInr / 1e5).toFixed(1)} L):** ₹${c.perCard?.toLocaleString("en-IN") ?? "–"} per card · ₹${c.perQualifiedLead?.toLocaleString("en-IN") ?? "–"} per HOT/WARM lead · ₹${c.perHotLead?.toLocaleString("en-IN") ?? "–"} per HOT lead.

## Top leads
| # | Company | Tier | Owner | Promised | Status |
|---|---|---|---|---|---|
${r.topLeads.map((l) => `| ${l.rank} | ${l.company ?? "?"} | ${l.tier} | ${l.owner}${l.coOwners.length ? ` (+${l.coOwners.join(", ")})` : ""} | ${l.promises.join("; ") || "—"} | ${l.status} |`).join("\n")}

## Competitor intel
${r.competitorIntel.map((x) => `- ${x}`).join("\n") || "- none recorded"}

## Suppliers met (for purchase)
${r.suppliers.map((x) => `- ${x}`).join("\n") || "- none"}

## Lessons for the next fair
${r.lessons.map((x) => `- ${x}`).join("\n") || "- not enough data yet"}
`;
}
