// Card-reading benchmark runner.
//   node --env-file=.env.local scripts/bench/cards.ts --reader claude-dual --split test [--limit 20] [--concurrency 4]
// Readers:
//   gold          harness self-check: prediction = gold label (must score perfectly)
//   single        one read by the configured vision model (VISION_PROVIDER, default gemini)
//   dual          two independent reads + character consensus (production path)
//   local         local fine-tuned VLM (LOCAL_VLM_URL), single read
//   local-dual    local VLM, two reads + consensus
// Each reader is scored RAW and after the PIPELINE (validators + the
// "reader flagged hidden → treat as partial" rule used in production).
// Writes reports/bench/cards-<reader>-<split>.json (per-card + summary).

import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import type { CardRead } from "../../agent/lib/card_schema.ts";
import { readOnce, readCardConsensus, usageLog, type Backend } from "../../agent/lib/vision.ts";
import { normalizePhone } from "../../agent/lib/phone.ts";
import { validateGstin } from "../../agent/lib/gstin.ts";
import { scoreCard, summarise, type CardScore } from "./score_cards.ts";

const args = Object.fromEntries(process.argv.slice(2).reduce<[string, string][]>((a, x, i, arr) => (x.startsWith("--") ? [...a, [x.slice(2), arr[i + 1] ?? ""]] : a), []));
const READER = args.reader ?? "gold";
const SPLIT = args.split ?? "test";
const LIMIT = Number(args.limit ?? 1e9);
const CONC = Number(args.concurrency ?? 4);
const DIR = resolve(`data/cards/${SPLIT}`);

interface Label { id: string; image: string | null; traps: string[]; gold: CardRead & { gstinValid?: boolean | null } }
let labels: Label[] = readFileSync(join(DIR, "labels.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
if (SPLIT === "real") {
  // Real photos: photos/NN.jpg, occlusion marks from occlusions.csv applied to gold.
  labels = labels.map((l, i) => ({ ...l, image: `photos/${String(i + 1).padStart(2, "0")}.jpg` })).filter((l) => existsSync(join(DIR, l.image!)));
}
labels = labels.slice(0, LIMIT);

/** Production post-processing applied to any reader's output. */
function pipeline(r: CardRead): CardRead {
  return {
    ...r,
    phones: r.phones.map((p) => {
      const n = normalizePhone(p.printed, r.city ?? undefined);
      const masked = p.hiddenDigits || n.kind === "partial" || n.kind === "invalid";
      return masked && !/X/i.test(p.printed) ? { ...p, printed: p.printed.replace(/\d(?=[^\d]*$)/, "X"), hiddenDigits: true } : p;
    }),
  };
}

async function predict(l: Label): Promise<{ pred: CardRead; disagreements: string[] }> {
  if (READER === "gold") return { pred: l.gold, disagreements: [] };
  const img = new Uint8Array(readFileSync(join(DIR, l.image!)));
  const backend: Backend = READER.startsWith("local") ? "local" : "model";
  if (READER.endsWith("dual")) { const c = await readCardConsensus(img, "image/jpeg", { backend }); return { pred: c.read, disagreements: c.disagreements }; }
  return { pred: await readOnce(img, "image/jpeg", { backend }), disagreements: [] };
}

const check = (g: string) => validateGstin(g).valid;
const results: { id: string; ms: number; error?: string; raw?: CardScore; piped?: CardScore; pred?: CardRead; disagreements?: string[] }[] = [];
let next = 0;
async function worker() {
  while (next < labels.length) {
    const l = labels[next++]!;
    const t0 = Date.now();
    try {
      const { pred, disagreements } = await predict(l);
      results.push({ id: l.id, ms: Date.now() - t0, raw: scoreCard(l.id, l.traps, l.gold, pred, check), piped: scoreCard(l.id, l.traps, l.gold, pipeline(pred), check), pred, disagreements });
    } catch (e) {
      results.push({ id: l.id, ms: Date.now() - t0, error: e instanceof Error ? e.message : String(e) });
    }
    process.stdout.write(`\r${results.length}/${labels.length}`);
  }
}
await Promise.all(Array.from({ length: Math.min(CONC, labels.length) }, worker));
process.stdout.write("\n");

const ok = results.filter((r) => r.raw);
const inTok = usageLog.reduce((a, u) => a + u.inputTokens, 0), outTok = usageLog.reduce((a, u) => a + u.outputTokens, 0);
// Price per million tokens, from env so it is explicit and auditable (defaults: Sonnet-class list price).
const PIN = Number(process.env.PRICE_IN_PER_MTOK ?? 3), POUT = Number(process.env.PRICE_OUT_PER_MTOK ?? 15);
const byTrap: Record<string, ReturnType<typeof summarise>> = {};
for (const t of new Set(ok.flatMap((r) => r.raw!.traps))) byTrap[t] = summarise(ok.filter((r) => r.raw!.traps.includes(t)).map((r) => r.piped!));
const report = {
  reader: READER, split: SPLIT, cards: labels.length, errors: results.filter((r) => r.error).map((r) => ({ id: r.id, error: r.error })),
  raw: summarise(ok.map((r) => r.raw!)), pipeline: summarise(ok.map((r) => r.piped!)), byTrap,
  latency: { meanMs: Math.round(ok.reduce((a, r) => a + r.ms, 0) / Math.max(1, ok.length)), p95Ms: [...ok.map((r) => r.ms)].sort((a, b) => a - b)[Math.floor(ok.length * 0.95)] ?? null },
  cost: { modelCalls: usageLog.length, inputTokens: inTok, outputTokens: outTok, usd: +((inTok * PIN + outTok * POUT) / 1e6).toFixed(4), usdPerCard: ok.length ? +(((inTok * PIN + outTok * POUT) / 1e6) / ok.length).toFixed(5) : null, priceAssumption: `$${PIN}/$${POUT} per MTok in/out` },
  perCard: results,
};
mkdirSync(resolve("reports/bench"), { recursive: true });
const out = resolve(`reports/bench/cards-${READER}-${SPLIT}.json`);
writeFileSync(out, JSON.stringify(report, null, 2));
const p = report.pipeline;
console.log(`${READER} on ${SPLIT}: ${ok.length}/${labels.length} ok`);
console.log(`  hallucinated completions ${p.hallucinatedCompletions}/${p.hiddenPhones} (gate: 0) | abstention recall ${(p.abstentionRecall * 100).toFixed(1)}% | over-abstention ${(p.overAbstentionRate * 100).toFixed(1)}%`);
console.log(`  phone exact (visible) ${(p.phoneExactVisible * 100).toFixed(1)}% | visible digits ${(p.visibleDigitAccuracy * 100).toFixed(1)}% | email ${(p.emailExact * 100).toFixed(1)}% | name ${(p.nameExact * 100).toFixed(1)}%`);
console.log(`  cost $${report.cost.usd} (${report.cost.usdPerCard}/card) | latency mean ${report.latency.meanMs} ms → ${out}`);
