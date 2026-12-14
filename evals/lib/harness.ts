// Shared eval helpers: act as a salesperson, attach a card photo, read the
// lead book directly (ground truth for what the agent DID, not what it SAID),
// approve/deny as a specific person, and a rubric judge for drafts.

import { readFileSync, existsSync, readdirSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import type { Book } from "../../agent/lib/store.ts";

export type Rep = "neha" | "anil" | "deepak" | "ravi";
// Sign as the rep with the same demo token the agent expects; a mismatch would silently fall back to the
// local developer identity, and every message would look like it came from one person.
export const as = (rep: Rep) => ({ headers: { "x-expo-rep": rep, "x-expo-token": process.env.EXPO_DEMO_TOKEN ?? "dev" } });

export function book(): Book {
  const p = process.env.EXPO_STORE!;
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Book) : ({ captures: [], contacts: [], accounts: [], commitments: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {} } as Book);
}
export function resetBook(): void {
  mkdirSync(resolve(process.env.EXPO_STORE!, ".."), { recursive: true });
  writeFileSync(process.env.EXPO_STORE!, JSON.stringify({ captures: [], contacts: [], accounts: [], commitments: [], proposals: [], outbox: [], suppliers: [], intel: [], ledger: [], counters: {} }));
  rmSync(process.env.EXPO_SENT_DIR!, { recursive: true, force: true });
}
export function sentFiles(): string[] {
  const d = process.env.EXPO_SENT_DIR!;
  return existsSync(d) ? readdirSync(d) : [];
}

/**
 * A user message with the REAL photo of a printed brief-case card attached (as the
 * Telegram channel would deliver it). Photos live in data/cards/cases-print/photos/NN.jpg,
 * where NN is the sheet number printed above each card (see SHOOTING.md there).
 */
const CASE_DIR = resolve("data/cards/cases-print");
export function casePhoto(caseId: string): string {
  const row = readFileSync(resolve(CASE_DIR, "labels.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l) as { id: string; sheetNo: number }).find((r) => r.id === caseId);
  if (!row) throw new Error(`unknown case ${caseId}`);
  const file = resolve(CASE_DIR, "photos", `${String(row.sheetNo).padStart(2, "0")}.jpg`);
  if (existsSync(file)) { notePhotoSource(caseId, "real photo"); return file; }
  // Until the printed sheet is photographed, fall back to the clean digital render of
  // the same card (same gold labels). The source is recorded per case so scores are
  // never reported as "real photo" when they weren't.
  const render = resolve("data/cards/cases", `${caseId}.jpg`);
  if (process.env.EVAL_REQUIRE_REAL_PHOTOS !== "1" && existsSync(render)) { notePhotoSource(caseId, "digital render"); return render; }
  throw new Error(`Missing real photo for ${caseId}: ${file}. Print and shoot per data/cards/cases-print/SHOOTING.md.`);
}
export function notePhotoSource(caseId: string, source: string): void {
  const p = resolve(process.env.EXPO_STORE ?? "data/runtime/eval/book.json", "..", "photo-sources.json");
  const cur = existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Record<string, string>) : {};
  cur[caseId] = source; mkdirSync(resolve(p, ".."), { recursive: true }); writeFileSync(p, JSON.stringify(cur, null, 2));
}
export function cardMessage(caseId: string, text: string) {
  const bytes = readFileSync(casePhoto(caseId));
  // A photo sent with no caption carries no text part (as a real channel delivers it).
  return [
    ...(text.trim() ? [{ type: "text" as const, text }] : []),
    { type: "file" as const, data: `data:image/jpeg;base64,${bytes.toString("base64")}`, mediaType: "image/jpeg", filename: `${caseId}.jpg` },
  ];
}

/** Rubric judge for a follow-up draft: each criterion 0/1 with a reason; returns mean. */
export async function judgeDraft(draft: string, context: string, criteria: string[]): Promise<{ score: number; message: string; metadata: Record<string, unknown> }> {
  const { generateText, Output } = await import("ai");
  const { judgeModel } = await import("../../agent/lib/models.ts");
  const { z } = await import("zod");
  const { modelFor } = await import("../../agent/lib/models.ts");
  const run = async (model: Awaited<ReturnType<typeof judgeModel>>) => generateText({
    model,
    temperature: 0,
    output: Output.object({ schema: z.object({ results: z.array(z.object({ criterion: z.string(), pass: z.boolean(), reason: z.string() })) }) }),
    system: "You grade sales follow-up drafts strictly against each criterion. Pass only if the draft clearly meets it. Judge only what is written.",
    prompt: `CONTEXT (what happened at the booth):\n${context}\n\nDRAFT:\n${draft}\n\nCRITERIA:\n${criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}`,
  });
  // Own quota first; flash-lite only if the judge model's daily quota is spent.
  let judgedBy = process.env.JUDGE_MODEL ?? "gemini-3.5-flash";
  let res;
  try { res = await run(await judgeModel()); }
  catch (e) {
    if (!/exceeded your current quota|RESOURCE_EXHAUSTED/i.test(String((e as Error).message))) throw e;
    judgedBy = "gemini-flash-lite-latest"; res = await run(await modelFor("gemini", judgedBy));
  }
  const object = res.output;
  const passed = object.results.filter((r) => r.pass).length;
  return { score: passed / criteria.length, message: object.results.filter((r) => !r.pass).map((r) => `✗ ${r.criterion}: ${r.reason}`).join("; ") || "all criteria met", metadata: { judgedBy, results: object.results } };
}
