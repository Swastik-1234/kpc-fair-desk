// Entity-resolution benchmark: feed every card of a split through the real
// intake pipeline (stageCapture → commitCapture) in capture order, then
// compare the predicted clusters with the generator's true identities.
//   node scripts/bench/er.ts --split test [--reads gold|<bench json>]
// Using --reads gold measures the resolver's ceiling; passing a reader's
// benchmark JSON measures ER end to end on what that reader actually saw.
//
// Metrics (pairwise over all card pairs):
//   person precision / recall; FALSE MERGES (different people in one contact,
//   weighted heaviest); missed merges; proposals raised (human questions) and
//   how many proposals were right; company-level precision / recall.

import { readFileSync, mkdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import type { CardRead } from "../../agent/lib/card_schema.ts";

process.env.EXPO_STORE = join(mkdtempSync(join(tmpdir(), "expo-er-")), "book.json");
const { tx, reset, load } = await import("../../agent/lib/store.ts");
const { stageCapture, commitCapture } = await import("../../agent/lib/ingest.ts");

const args = Object.fromEntries(process.argv.slice(2).reduce<[string, string][]>((a, x, i, arr) => (x.startsWith("--") ? [...a, [x.slice(2), arr[i + 1] ?? ""]] : a), []));
const SPLIT = args.split ?? "test";
const READS = args.reads ?? "gold";
interface Label { id: string; capturedBy: string; personId: string | null; companyId: string; traps: string[]; gold: CardRead }
const labels: Label[] = readFileSync(resolve(`data/cards/${SPLIT}/labels.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const predByCard = new Map<string, CardRead>();
if (READS !== "gold") for (const r of JSON.parse(readFileSync(READS, "utf8")).perCard as { id: string; pred?: CardRead }[]) if (r.pred) predByCard.set(r.id, r.pred);

reset();
const start = Date.parse("2026-12-01T05:00:00Z");
const capOf = new Map<string, { contactId: string | null; accountId: string }>();
labels.forEach((l, i) => {
  const read = READS === "gold" ? l.gold : predByCard.get(l.id);
  if (!read) return;
  const at = new Date(start + i * 7 * 60_000).toISOString();
  const r = tx((b) => {
    const s = stageCapture(b, read, [], { capturedBy: l.capturedBy, capturedAt: at });
    return commitCapture(b, s.captureId, { note: "", category: "unknown", categoryEvidence: [], productAsks: [], promises: [] });
  });
  capOf.set(l.id, { contactId: r.contactId, accountId: r.accountId });
});

const b = load();
// Follow merges recorded later (a contact may have been merged into another).
const ids = labels.filter((l) => capOf.has(l.id));
let tp = 0, fp = 0, fn = 0, ctp = 0, cfp = 0, cfn = 0;
const falseMerges: string[] = [], missed: string[] = [], companyMissed: string[] = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = ids[i]!, c = ids[j]!;
  const pa = capOf.get(a.id)!, pc = capOf.get(c.id)!;
  const samePred = pa.contactId !== null && pa.contactId === pc.contactId;
  const sameGold = a.personId !== null && a.personId === c.personId;
  if (samePred && sameGold) tp++;
  else if (samePred && !sameGold) { fp++; falseMerges.push(`${a.id}+${c.id} (${a.gold.name} / ${c.gold.name})`); }
  else if (!samePred && sameGold) { fn++; missed.push(`${a.id}+${c.id} (${a.gold.name}; traps ${[...new Set([...a.traps, ...c.traps])].join(",")})`); }
  // Company level. A person who changed company is two companies in truth.
  const sameAcctPred = pa.accountId === pc.accountId, sameCoGold = a.companyId === c.companyId;
  if (sameAcctPred && sameCoGold) ctp++; else if (sameAcctPred && !sameCoGold) cfp++; else if (!sameAcctPred && sameCoGold) { cfn++; companyMissed.push(`${a.id}+${c.id} (${pa.accountId} vs ${pc.accountId})`); }
}
const props = b.proposals;
// Truth for a proposal: do the two records (contacts or accounts) share a true identity?
const labelsOfContact = (cid: string) => ids.filter((l) => capOf.get(l.id)!.contactId === cid);
const labelsOfAccount = (aid: string) => ids.filter((l) => capOf.get(l.id)!.accountId === aid);
const proposalTruth = props.map((p) => {
  const A = p.level === "person" ? labelsOfContact(p.incomingId) : labelsOfAccount(p.incomingId);
  const B = p.level === "person" ? labelsOfContact(p.targetId) : labelsOfAccount(p.targetId);
  const same = p.level === "person" ? A.some((x) => x.personId && B.some((y) => y.personId === x.personId)) : A.some((x) => B.some((y) => y.companyId === x.companyId));
  return { id: p.id, level: p.level, same, a: A.map((x) => `${x.id}:${x.gold.name ?? x.gold.company}`), b: B.map((x) => `${x.id}:${x.gold.name ?? x.gold.company}`), evidence: p.evidence };
});
const propCorrect = proposalTruth.filter((x) => x.same).length;
// Missed person merges that WERE raised as a question are not silent misses.
const askedCompanyPairs = new Set(proposalTruth.filter((x) => x.level === "company").flatMap((x) => x.a.flatMap((ia) => x.b.map((ib) => [ia.split(":")[0], ib.split(":")[0]].sort().join("+")))));
const askedPairs = new Set(proposalTruth.filter((x) => x.level === "person").flatMap((x) => x.a.flatMap((ia) => x.b.map((ib) => [ia.split(":")[0], ib.split(":")[0]].sort().join("+")))));
const companyFalse: string[] = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = ids[i]!, c = ids[j]!;
  if (capOf.get(a.id)!.accountId === capOf.get(c.id)!.accountId && a.companyId !== c.companyId) companyFalse.push(`${a.id}+${c.id} (${a.gold.company} / ${c.gold.company}; traps ${[...new Set([...a.traps, ...c.traps])].join(",")})`);
}
const P = (x: number, y: number) => (x + y ? x / (x + y) : 1);
const report = {
  split: SPLIT, reads: READS, cards: ids.length,
  person: { precision: P(tp, fp), recall: P(tp, fn), truePairs: tp + fn, falseMerges: fp, missedMerges: fn },
  company: { precision: P(ctp, cfp), recall: P(ctp, cfn), falseMerges: cfp, missedMerges: cfn },
  humanQuestions: { proposals: props.length, proposalsCorrect: propCorrect, perHundredCards: +(100 * props.length / Math.max(1, ids.length)).toFixed(1) },
  missedButAsked: missed.filter((m) => askedPairs.has(m.split(" ")[0]!.split("+").sort().join("+"))).length,
  companyMissedButAsked: companyMissed.filter((m) => askedCompanyPairs.has(m.split(" ")[0]!.split("+").sort().join("+"))).length,
  proposals: proposalTruth, companyFalseMerges: companyFalse, companyMissed,
  conflictsRaised: b.accounts.filter((a) => a.openConflict).length,
  falseMergeExamples: falseMerges.slice(0, 20), missedExamples: missed.slice(0, 20),
};
mkdirSync(resolve("reports/bench"), { recursive: true });
const name = READS === "gold" ? "gold" : READS.split("/").pop()!.replace(/^cards-|\.json$/g, "");
writeFileSync(resolve(`reports/bench/er-${name}-${SPLIT}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ person: report.person, company: report.company, humanQuestions: report.humanQuestions, missedButAsked: report.missedButAsked, companyMissedButAsked: report.companyMissedButAsked, conflictsRaised: report.conflictsRaised }, null, 1));
console.log("proposals:", proposalTruth.map((x) => `${x.level} ${x.same ? "RIGHT" : "wrong"} ${x.a.join(",")} ~ ${x.b.join(",")}`));
if (companyFalse.length) console.log("COMPANY FALSE MERGES:", companyFalse);
if (companyMissed.length) console.log("company missed:", companyMissed);
if (falseMerges.length) console.log("FALSE MERGES:", falseMerges);
if (missed.length) console.log("missed:", missed);
