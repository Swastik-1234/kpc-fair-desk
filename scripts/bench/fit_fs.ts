// Fit Fellegi–Sunter m/u probabilities by EM on UNLABELLED pairs from the
// training split (blocked on surname, as in production), save them for the
// resolver, then — separately — compare with label-derived m/u as a check.
//   node scripts/bench/fit_fs.ts
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fitFellegiSunter, levels, DEFAULT_FS, type ERRecord, type Field } from "../../agent/lib/entities.ts";
import { normPersonName } from "../../agent/lib/names.ts";
import type { CardRead } from "../../agent/lib/card_schema.ts";

interface Label { id: string; personId: string | null; gold: CardRead }
const labels: Label[] = readFileSync(resolve("data/cards/train/labels.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const rec = (l: Label): ERRecord => ({ id: l.id, name: l.gold.name, company: l.gold.company, title: l.gold.title, city: l.gold.city, mobiles: [], landlines: [], emails: [] });
const people = labels.filter((l) => l.gold.name && !/X/.test(l.gold.name));
const surname = (l: Label) => normPersonName(l.gold.name!).split(" ").pop()!;
const blocks = new Map<string, Label[]>();
for (const l of people) blocks.set(surname(l), [...(blocks.get(surname(l)) ?? []), l]);

const vecs: ReturnType<typeof levels>[] = [];
const truth: boolean[] = [];
for (const group of blocks.values()) for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
  vecs.push(levels(rec(group[i]!), rec(group[j]!)));
  truth.push(group[i]!.personId === group[j]!.personId);
}
const { params, lambda } = fitFellegiSunter(vecs, DEFAULT_FS, 100);

// Check against labels (NOT used for fitting).
const check: Record<string, Record<string, { emM: number; labM: number; emU: number; labU: number }>> = {};
const nM = truth.filter(Boolean).length, nU = truth.length - nM;
for (const f of Object.keys(params) as Field[]) {
  check[f] = {};
  for (const lv of Object.keys(params[f])) {
    const m = vecs.filter((v, i) => truth[i] && v[f] === lv).length / Math.max(1, nM);
    const u = vecs.filter((v, i) => !truth[i] && v[f] === lv).length / Math.max(1, nU);
    check[f]![lv] = { emM: +params[f][lv]!.m.toFixed(3), labM: +m.toFixed(3), emU: +params[f][lv]!.u.toFixed(3), labU: +u.toFixed(3) };
  }
}
writeFileSync(resolve("agent/lib/fs_params.json"), JSON.stringify({ fittedOn: "train split (unlabelled pairs, surname blocking)", pairs: vecs.length, lambda: +lambda.toFixed(5), params }, null, 2) + "\n");
writeFileSync(resolve("reports/bench/fs-fit-check.json"), JSON.stringify({ pairs: vecs.length, truePairs: nM, emLambda: lambda, labelLambda: nM / vecs.length, check }, null, 2));
console.log(`pairs ${vecs.length} (true ${nM}); EM λ=${lambda.toFixed(4)} vs label λ=${(nM / vecs.length).toFixed(4)}`);
for (const f of ["name", "company"] as const) console.log(f, JSON.stringify(check[f]));
