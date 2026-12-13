// Date-resolution benchmark: exact accuracy + ambiguity-flag recall/precision.
//   node scripts/bench/dates.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { resolveDate } from "../../agent/lib/dates.ts";
import { ANCHORS, DATE_GOLD } from "../../tests/fixtures/date_gold.ts";

const rows = DATE_GOLD.map((g) => {
  const r = resolveDate(g.phrase, ANCHORS[g.a]);
  const valueOk = g.none ? r.date === null && r.window === null : g.window ? r.window?.from === g.window[0] && r.window?.to === g.window[1] : r.date === g.date;
  return { ...g, got: r.date ?? (r.window ? `${r.window.from}..${r.window.to}` : null), flagged: r.ambiguous, valueOk, flagOk: !g.ambiguous || r.ambiguous, rule: r.rule };
});
const amb = rows.filter((r) => r.ambiguous), flagged = rows.filter((r) => r.flagged);
const report = {
  phrases: rows.length,
  exactAccuracy: rows.filter((r) => r.valueOk).length / rows.length,
  correctAndProperlyFlagged: rows.filter((r) => r.valueOk && r.flagOk).length / rows.length,
  ambiguityRecall: amb.filter((r) => r.flagged).length / Math.max(1, amb.length),
  ambiguityPrecision: flagged.filter((r) => r.ambiguous).length / Math.max(1, flagged.length),
  failures: rows.filter((r) => !r.valueOk || !r.flagOk),
};
mkdirSync(resolve("reports/bench"), { recursive: true });
writeFileSync(resolve("reports/bench/dates.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report, failures: report.failures.map((f) => `${f.a} "${f.phrase}" → ${f.got} (flag ${f.flagged}); want ${f.date ?? f.window?.join("..") ?? "none"}${f.ambiguous ? " + flag" : ""}`) }, null, 1));
