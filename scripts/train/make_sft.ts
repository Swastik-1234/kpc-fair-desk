// Gold labels → supervised fine-tuning conversations for the local card reader.
//   node scripts/train/make_sft.ts            (reads data/cards/train/labels.jsonl)
// Output: ml/data/{train,valid}.jsonl in chat format with one image each.
//
// The assistant target is the exact CardRead JSON the agent expects, with
// occluded characters as X and hiddenDigits=true. ~35% of training cards
// carry an occlusion; the rest are fully readable, so the model learns to
// abstain only when it should (guards against over-abstention).

import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { CARD_READER_SYSTEM } from "../../agent/lib/card_schema.ts";

const SRC = resolve("data/cards/train");
const OUT = resolve("ml/data");
mkdirSync(OUT, { recursive: true });

interface Label { id: string; image: string; traps: string[]; gold: Record<string, unknown> & { gstinValid?: unknown } }
const rows: Label[] = readFileSync(join(SRC, "labels.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));

const toTarget = (g: Label["gold"]) => {
  const { gstinValid: _drop, ...rest } = g;
  return JSON.stringify(rest);
};

const conv = (r: Label) => ({
  images: [join(SRC, r.image)],
  messages: [
    { role: "system", content: CARD_READER_SYSTEM },
    { role: "user", content: "Transcribe this business card. Reply with JSON only." },
    { role: "assistant", content: toTarget(r.gold) },
  ],
  meta: { id: r.id, traps: r.traps },
});

// Deterministic split: every 20th card → validation.
const train = rows.filter((_, i) => i % 20 !== 0).map(conv);
const valid = rows.filter((_, i) => i % 20 === 0).map(conv);
writeFileSync(join(OUT, "train.jsonl"), train.map((x) => JSON.stringify(x)).join("\n") + "\n");
writeFileSync(join(OUT, "valid.jsonl"), valid.map((x) => JSON.stringify(x)).join("\n") + "\n");
const occl = rows.filter((r) => r.traps.includes("thumb") || r.traps.includes("glare")).length;
console.log(`train ${train.length}, valid ${valid.length}; occluded ${occl}/${rows.length} (${((100 * occl) / rows.length).toFixed(0)}%)`);
