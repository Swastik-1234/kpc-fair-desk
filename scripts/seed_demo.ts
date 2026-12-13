// Demo seed: the brief's seven cards, run through the REAL decision code
// (validators, entity resolution, dates, scoring, routing) with the brief's notes.
// No model calls and no photos; it only makes the dashboard meaningful at first launch.
// Real use: send card photos from Telegram or the Rep chat instead.
//   node scripts/seed_demo.ts            (resets data/runtime/book.json)
import { tx, reset } from "../agent/lib/store.ts";
import { stageCapture, commitCapture } from "../agent/lib/ingest.ts";
import * as F from "../tests/fixtures/cases.ts";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

// Each seeded card gets its card image, so every profile shows the photo it was read from.
const PHOTOS = resolve(process.env.EXPO_PHOTOS_DIR ?? "data/runtime/cards");
mkdirSync(PHOTOS, { recursive: true });
const IMAGE = new Map<unknown, string>([[F.vikramNeha, "case_vikram_neha"], [F.vikramAnil, "case_vikram_anil"], [F.krishnan, "case_krishnan"], [F.precitech, "case_precitech"], [F.sofia, "case_sofia"], [F.tiwari, "case_tiwari"], [F.ajay, "case_ajay"]]);

reset();
for (const c of [F.vikramNeha, F.vikramAnil, F.krishnan, F.precitech, F.sofia, F.tiwari, F.ajay]) {
  const r = tx((b) => {
    const s = stageCapture(b, c.read, [], { capturedBy: c.rep, capturedAt: c.at });
    const img = resolve("data/cards/cases", `${IMAGE.get(c)}.jpg`);
    if (existsSync(img)) copyFileSync(img, join(PHOTOS, `${s.captureId}.jpg`));
    return commitCapture(b, s.captureId, c.signals);
  });
  console.log(`${c.rep.padEnd(6)} ${c.read.name ?? c.read.company} → ${r.score.tier}; ${r.personDecision}${r.conflict ? " · CONFLICT" : ""}`);
}
console.log("seeded data/runtime/book.json");
