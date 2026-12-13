// Demo seed: the brief's seven cards, run through the REAL decision code
// (validators, entity resolution, dates, scoring, routing) with the brief's notes.
// No model calls and no photos; it only makes the dashboard meaningful at first launch.
// Real use: send card photos from Telegram or the Rep chat instead.
//   node scripts/seed_demo.ts            (resets data/runtime/book.json)
import { tx, reset } from "../agent/lib/store.ts";
import { stageCapture, commitCapture } from "../agent/lib/ingest.ts";
import * as F from "../tests/fixtures/cases.ts";

reset();
for (const c of [F.vikramNeha, F.vikramAnil, F.krishnan, F.precitech, F.sofia, F.tiwari, F.ajay]) {
  const r = tx((b) => {
    const s = stageCapture(b, c.read, [], { capturedBy: c.rep, capturedAt: c.at });
    return commitCapture(b, s.captureId, c.signals);
  });
  console.log(`${c.rep.padEnd(6)} ${c.read.name ?? c.read.company} → ${r.score.tier}; ${r.personDecision}${r.conflict ? " · CONFLICT" : ""}`);
}
console.log("seeded data/runtime/book.json");
