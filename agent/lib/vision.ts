// Card reading backends + dual-read consensus.
//
// Why two reads: Sansan's production system gets its accuracy from two
// independent transcriptions that must agree. We automate that: two
// independent model reads; a character position where the reads disagree
// becomes X (unknown) instead of picking one. Agreement is the calibrated
// confidence signal; a single model's self-reported confidence is not.

import { CARD_READER_SYSTEM, CardRead } from "./card_schema.ts";

export type Backend = "model" | "local";

export interface ReadOptions { backend?: Backend; signal?: AbortSignal; secondPass?: boolean }

import { visionModel } from "./models.ts";

/** Token usage of every vision call in this process (read by the benchmark for cost per card). */
export const usageLog: { model: string; inputTokens: number; outputTokens: number; ms: number }[] = [];

async function readWithModel(image: Uint8Array, mediaType: string, variant: 0 | 1, signal?: AbortSignal, override?: import("ai").LanguageModel, maxRetries = 6): Promise<CardRead> {
  const { generateText, Output } = await import("ai");
  const instruction = variant === 0
    ? "Transcribe this business card."
    : "Transcribe this business card. Read every phone number, email and GSTIN character by character, left to right; mark any character you are not sure of as X.";
  const model = override ?? (await visionModel());
  const t0 = Date.now();
  const { output: object, usage } = await generateText({
    model,
    output: Output.object({ schema: CardRead }),
    system: CARD_READER_SYSTEM,
    temperature: 0,
    maxRetries, // 503 "high demand" spells are transient; AI SDK backs off exponentially
    messages: [{ role: "user", content: [{ type: "file", data: image, mediaType }, { type: "text", text: instruction }] }],
    abortSignal: signal,
  });
  usageLog.push({ model: String((model as { modelId?: string }).modelId ?? "vision"), inputTokens: usage?.inputTokens ?? 0, outputTokens: usage?.outputTokens ?? 0, ms: Date.now() - t0 });
  return object;
}

/** Local fine-tuned VLM behind an OpenAI-compatible server (mlx_vlm.server / ml/serve.py). */
async function readWithLocal(image: Uint8Array, mediaType: string, signal?: AbortSignal): Promise<CardRead> {
  const url = process.env.LOCAL_VLM_URL ?? "http://127.0.0.1:8090/v1/chat/completions";
  const b64 = Buffer.from(image).toString("base64");
  const res = await fetch(url, {
    method: "POST", signal,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.LOCAL_VLM_MODEL ?? "expo-card-reader",
      temperature: 0, max_tokens: 700,
      messages: [
        { role: "system", content: CARD_READER_SYSTEM },
        { role: "user", content: [{ type: "image_url", image_url: { url: `data:${mediaType};base64,${b64}` } }, { type: "text", text: "Transcribe this business card. Reply with JSON only." }] },
      ],
    }),
  });
  if (!res.ok) throw new Error(`local VLM ${res.status}: ${await res.text()}`);
  const data = await res.json() as { choices: { message: { content: string } }[] };
  const text = data.choices[0]?.message.content ?? "";
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return CardRead.parse(JSON.parse(json));
}

// A free tier's DAILY quota doesn't come back with retries. Once a model says its quota is
// spent, skip it for an hour and go straight to the next model, instead of backing off for minutes.
const quotaSpentUntil = new Map<string, number>();
const dailyQuota = (msg: string) => /exceeded your current quota|RESOURCE_EXHAUSTED|per ?day/i.test(msg);
const transient = (msg: string) => /quota|rate|429|503|overloaded|high demand|unavailable|ETIMEDOUT|timeout/i.test(msg);

export async function readOnce(image: Uint8Array, mediaType: string, o: ReadOptions = {}, variant: 0 | 1 = 0): Promise<CardRead> {
  if (o.backend === "local") return readWithLocal(image, mediaType, o.signal);
  // Fallback chain (pattern from the author's voice agent): free tiers rate-limit and have
  // "high demand" spells, and each model has its own quota.
  const primary = process.env.VISION_MODEL ?? "gemini-flash-latest";
  const fallbacks = (process.env.VISION_FALLBACK_MODELS ?? "gemini-3.7-flash,gemini-3.5-flash,gemini-flash-lite-latest").split(",").map((x) => x.trim()).filter(Boolean);
  const chain = [primary, ...fallbacks.filter((f) => f !== primary)];
  const { modelFor, providerOf } = await import("./models.ts");
  if (providerOf("VISION_PROVIDER", "gemini") !== "gemini") return readWithModel(image, mediaType, variant, o.signal);
  let last: unknown = new Error("every vision model is out of quota for now");
  for (const id of chain) {
    if ((quotaSpentUntil.get(id) ?? 0) > Date.now()) continue;
    try { return await readWithModel(image, mediaType, variant, o.signal, await modelFor("gemini", id), id === chain.at(-1) ? 6 : 2); }
    catch (e) {
      last = e;
      const msg = e instanceof Error ? `${e.message} ${(e as { responseBody?: string }).responseBody ?? ""}` : String(e);
      if (dailyQuota(msg)) { quotaSpentUntil.set(id, Date.now() + 3_600_000); console.warn(`[vision] ${id}: daily quota spent; skipping it for 1 h`); continue; }
      if (!transient(msg) || o.signal?.aborted) throw e;
    }
  }
  throw last;
}

/** Character-level consensus for identifiers: agreeing chars kept, disagreeing → X. */
export function consensusString(a: string | null, b: string | null): { value: string | null; agreed: boolean } {
  if (a === null && b === null) return { value: null, agreed: true };
  if (a === null || b === null) return { value: a ?? b, agreed: false };
  const na = a.replace(/\s+/g, " ").trim(), nb = b.replace(/\s+/g, " ").trim();
  if (na === nb) return { value: na, agreed: true };
  const da = na.replace(/[^0-9Xx]/g, ""), db = nb.replace(/[^0-9Xx]/g, "");
  if (da.length && da.length === db.length) {
    // Same digit count: merge position-wise into a's formatting.
    let k = 0;
    const merged = na.replace(/[0-9Xx]/g, () => { const c1 = da[k]!, c2 = db[k]!; k++; return c1 === c2 ? c1 : "X"; });
    return { value: merged, agreed: false };
  }
  return { value: na, agreed: false };
}

function normDigits(s: string): string { return s.replace(/[^0-9Xx+]/g, "").toUpperCase(); }

export interface ConsensusRead { read: CardRead; disagreements: string[]; reads: CardRead[] }

/** Two independent reads; identifiers reconciled character by character. */
export async function readCardConsensus(image: Uint8Array, mediaType: string, o: ReadOptions = {}): Promise<ConsensusRead> {
  const [r1, r2] = await Promise.all([readOnce(image, mediaType, o, 0), o.secondPass === false ? null : readOnce(image, mediaType, o, 1)]);
  if (!r2) return { read: r1, disagreements: [], reads: [r1] };
  const dis: string[] = [];
  const out: CardRead = structuredClone(r1);

  // Phones: pair by digit-similarity, then character consensus.
  const used = new Set<number>();
  out.phones = r1.phones.map((p, i) => {
    let best = -1, bestScore = -1;
    r2.phones.forEach((q, j) => {
      if (used.has(j)) return;
      const a = normDigits(p.printed), b = normDigits(q.printed);
      let s = 0; for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[a.length - 1 - k] === b[b.length - 1 - k]) s++;
      if (s > bestScore) { bestScore = s; best = j; }
    });
    if (best < 0) { dis.push(`phone[${i}] seen by one read only`); return { ...p, hiddenDigits: true }; }
    used.add(best);
    const q = r2.phones[best]!;
    const c = consensusString(p.printed, q.printed);
    if (!c.agreed) dis.push(`phone[${i}] reads differ: "${p.printed}" vs "${q.printed}"`);
    return { printed: c.value ?? p.printed, label: p.label === q.label ? p.label : p.label, hiddenDigits: p.hiddenDigits || q.hiddenDigits || !c.agreed || /X/i.test(c.value ?? "") };
  });
  r2.phones.forEach((q, j) => { if (!used.has(j)) { dis.push(`phone "${q.printed}" seen by second read only`); } });

  const g = consensusString(r1.gstin, r2.gstin);
  if (!g.agreed) dis.push(`gstin reads differ: ${r1.gstin} vs ${r2.gstin}`);
  out.gstin = g.value;

  const emails1 = new Set(r1.emails.map((e) => e.toLowerCase().trim()));
  const emails2 = new Set(r2.emails.map((e) => e.toLowerCase().trim()));
  out.emails = [...emails1].filter((e) => emails2.has(e));
  for (const e of [...emails1, ...emails2]) if (!(emails1.has(e) && emails2.has(e))) dis.push(`email "${e}" not confirmed by both reads`);

  for (const f of ["name", "company", "title", "website"] as const) {
    const a = r1[f], b = r2[f];
    if ((a ?? "").toLowerCase().trim() !== (b ?? "").toLowerCase().trim()) dis.push(`${f} reads differ: ${a} vs ${b}`);
  }
  out.unreadable = [...new Set([...r1.unreadable, ...r2.unreadable])];
  out.cardCount = Math.max(r1.cardCount, r2.cardCount);
  return { read: out, disagreements: dis, reads: [r1, r2] };
}
