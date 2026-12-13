// Model selection, all from env, so the project runs on FREE tiers by default:
//   agent loop + drafting : Sarvam 105B, Gemini fallback when Sarvam is out of credit  AGENT_PROVIDER=sarvam
//   card reading (vision) : Gemini free tier (no billing account)               VISION_PROVIDER=gemini
//   eval judge            : Gemini free tier                                     JUDGE_PROVIDER=gemini
// Any of them can be switched to "gemini", "sarvam" or "anthropic" with one env var.

import type { LanguageModel } from "ai";

export type Provider = "sarvam" | "gemini" | "anthropic";

const DEFAULTS: Record<Provider, string> = {
  sarvam: process.env.SARVAM_CHAT_MODEL ?? "sarvam-105b",
  gemini: process.env.GEMINI_MODEL ?? "gemini-flash-latest",
  anthropic: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
};

/**
 * eve evaluates agent.ts at BUILD time, so a missing key must not break the build.
 * We warn once and let the provider fail with its own auth error at call time.
 */
const warned = new Set<string>();
function need(name: string): string {
  const v = process.env[name];
  if (!v && !warned.has(name)) {
    warned.add(name);
    console.warn(`[expo-aftermath] ${name} is not set in .env.local; calls to this model will fail until it is.`);
  }
  return v ?? "";
}

/** Free-tier quotas are per model: the agent loop and card reading use different Gemini models so they don't compete. */
export const GEMINI_AGENT_DEFAULT = "gemini-flash-lite-latest";

/** The agent brain. Sarvam first; when Sarvam is out of credit, rate-limited or down, Gemini answers (like Asha's fallback chain). */
const inEval = () => process.env.EVE_EVALUATION === "1"; // set by `eve eval` in its agent server

/** Evals stay off paid Sarvam credit (as in Asha): Gemini unless EVAL_AGENT_PROVIDER=sarvam. */
export function agentProvider(): Provider {
  return inEval() ? ((process.env.EVAL_AGENT_PROVIDER as Provider | undefined) ?? "gemini") : providerOf("AGENT_PROVIDER", "sarvam");
}

export async function agentModel(): Promise<LanguageModel> {
  const provider = agentProvider();
  const primary = await modelFor(provider, process.env.AGENT_MODEL ?? (provider === "gemini" ? GEMINI_AGENT_DEFAULT : undefined));
  // In evals a score must say which model earned it, so no silent fallback there.
  const fb = inEval() ? "none" : (process.env.AGENT_FALLBACK ?? (provider === "sarvam" ? "gemini" : "none"));
  if (fb === "none" || fb === provider) return audited(primary, provider);
  const fallback = await modelFor(fb as Provider, fb === "gemini" ? (process.env.AGENT_FALLBACK_MODEL ?? GEMINI_AGENT_DEFAULT) : undefined);
  return audited(withFallback(primary, fallback, provider, fb), provider);
}

// After a quota / auth error, skip the primary for a while instead of failing every call first.
let primaryDownUntil = 0;
const SKIP_MS = Number(process.env.AGENT_FALLBACK_SKIP_MS ?? 10 * 60_000);
function fallbackWorthy(e: unknown): boolean {
  const err = e as { statusCode?: number; responseBody?: string; message?: string; name?: string };
  if (err?.name === "AbortError") return false;
  const txt = `${err?.message ?? ""} ${err?.responseBody ?? ""}`;
  return [401, 402, 403, 408, 429, 500, 502, 503, 504].includes(err?.statusCode ?? 0) || /insufficient_quota|No credits|rate limit|timeout|ECONNRESET|fetch failed/i.test(txt);
}
function withFallback(primary: LanguageModel, fallback: LanguageModel, pName: string, fName: string): LanguageModel {
  type M = { doGenerate: (p: unknown) => Promise<unknown>; doStream: (p: unknown) => Promise<unknown> };
  const P = primary as unknown as M, F = fallback as unknown as M;
  const run = async (kind: "doGenerate" | "doStream", params: unknown) => {
    if (Date.now() < primaryDownUntil) return F[kind](params);
    try { return await P[kind](params); }
    catch (e) {
      if (!fallbackWorthy(e)) throw e;
      const quota = /insufficient_quota|No credits|40[123]/.test(`${(e as Error).message} ${(e as { responseBody?: string }).responseBody ?? ""} ${(e as { statusCode?: number }).statusCode ?? ""}`);
      if (quota) primaryDownUntil = Date.now() + SKIP_MS;
      console.warn(`[expo-aftermath] ${pName} failed (${(e as Error).message?.slice(0, 80)}); answering with ${fName}${quota ? ` for the next ${Math.round(SKIP_MS / 60_000)} min` : ""}.`);
      return F[kind](params);
    }
  };
  return new Proxy(primary as object, {
    get(t, k, r) {
      if (k === "doGenerate" || k === "doStream") return (params: unknown) => run(k, params);
      return Reflect.get(t, k, r);
    },
  }) as unknown as LanguageModel;
}

// EXPO_PROMPT_AUDIT=1 logs what each agent call sends, by part, and the real token counts it cost.
function audited(model: LanguageModel, label: string): LanguageModel {
  if (process.env.EXPO_PROMPT_AUDIT !== "1") return model;
  type Params = { prompt: { role: string; content: unknown }[]; tools?: { name: string; description?: string; inputSchema?: unknown }[] };
  const M = model as unknown as { doGenerate: (p: Params) => Promise<{ usage?: unknown }>; doStream: (p: Params) => Promise<unknown> };
  const report = (p: Params) => {
    const sys = p.prompt.filter((m) => m.role === "system").map((m) => (typeof m.content === "string" ? m.content : JSON.stringify(m.content))).join("\n");
    const msgs = JSON.stringify(p.prompt.filter((m) => m.role !== "system")).length;
    const tools = (p.tools ?? []).map((t) => ({ name: t.name, chars: JSON.stringify(t).length })).sort((a, b) => b.chars - a.chars);
    const toolChars = tools.reduce((n, t) => n + t.chars, 0);
    console.warn(`[prompt-audit ${label}] system ${sys.length} chars · tools ${tools.length} = ${toolChars} chars · messages ${msgs} chars (≈ ${Math.round((sys.length + toolChars + msgs) / 3.6)} tokens)`);
    console.warn(`[prompt-audit ${label}] tools: ${tools.map((t) => `${t.name} ${t.chars}`).join(", ")}`);
    if (process.env.EXPO_PROMPT_AUDIT_DUMP) { void import("node:fs").then((fs) => fs.writeFileSync(process.env.EXPO_PROMPT_AUDIT_DUMP!, JSON.stringify({ system: sys, tools: p.tools }, null, 2))); }
  };
  return new Proxy(model as object, {
    get(t, k, r) {
      if (k === "doGenerate") return async (p: Params) => { report(p); const out = await M.doGenerate(p); console.warn(`[prompt-audit ${label}] usage ${JSON.stringify(out.usage)}`); return out; };
      if (k === "doStream") return async (p: Params) => { report(p); return M.doStream(p); };
      return Reflect.get(t, k, r);
    },
  }) as unknown as LanguageModel;
}

export async function modelFor(provider: Provider, modelId?: string): Promise<LanguageModel> {
  const id = modelId ?? DEFAULTS[provider];
  if (provider === "sarvam") {
    const { createOpenAICompatible } = await import("@ai-sdk/openai-compatible");
    const { wrapLanguageModel } = await import("ai");
    type Mw = import("ai").LanguageModelMiddleware;
    const base = createOpenAICompatible({
      name: "sarvam",
      baseURL: process.env.SARVAM_BASE_URL ?? "https://api.sarvam.ai/v1",
      apiKey: need("SARVAM_API_KEY"),
      headers: { "api-subscription-key": need("SARVAM_API_KEY") },
    }).chatModel(id);
    // Sarvam's chat API is text-only and wants user content as one string. The agent brain
    // never needs pixels anyway: card photos are read in isolation by read_card (vision model).
    // So image/file parts become a short note; eve's "Attached file <path>" label stays, which
    // is what the agent passes to read_card.
    return wrapLanguageModel({
      model: base as never,
      middleware: {
        transformParams: async ({ params }: Parameters<NonNullable<Mw["transformParams"]>>[0]) => ({
          ...params,
          prompt: params.prompt.map((m: (typeof params.prompt)[number]) => {
            if (m.role !== "user" || typeof m.content === "string") return m;
            const text = m.content
              .map((p: { type: string; text?: string }) => (p.type === "text" ? p.text : `[${(p as { mediaType?: string }).mediaType ?? "file"} attachment${(p as { filename?: string }).filename ? ` ${(p as { filename?: string }).filename}` : ""}: not shown to you; use read_card / transcribe_voice_note with its "Attached file" path]`))
              .join("\n");
            return { ...m, content: [{ type: "text" as const, text }] };
          }),
        }),
      } satisfies Mw,
    }) as unknown as LanguageModel;
  }
  if (provider === "gemini") {
    const { createGoogleGenerativeAI } = await import("@ai-sdk/google");
    const { wrapLanguageModel } = await import("ai");
    type Mw = import("ai").LanguageModelMiddleware;
    const base = createGoogleGenerativeAI({ apiKey: need("GEMINI_API_KEY") })(id);
    // Gemini rejects empty text parts ("Text parts require a non-empty 'text' string"), which is
    // exactly what a photo sent with no caption produces. Drop them; keep the message non-empty.
    return wrapLanguageModel({
      model: base as never,
      middleware: {
        transformParams: async ({ params }: Parameters<NonNullable<Mw["transformParams"]>>[0]) => ({
          ...params,
          prompt: params.prompt.map((m: (typeof params.prompt)[number]) => {
            if (m.role !== "user" || typeof m.content === "string") return m;
            const kept = m.content.filter((p: { type: string; text?: string }) => p.type !== "text" || (p.text ?? "").trim() !== "");
            return { ...m, content: kept.length ? kept : [{ type: "text" as const, text: "(no caption)" }] };
          }),
        }),
      } satisfies Mw,
    }) as unknown as LanguageModel;
  }
  const { anthropic } = await import("eve/models/anthropic");
  return anthropic(id) as unknown as LanguageModel;
}

export const providerOf = (envName: string, fallback: Provider): Provider =>
  ((process.env[envName] as Provider | undefined) ?? fallback);

export const visionModel = () => modelFor(providerOf("VISION_PROVIDER", "gemini"), process.env.VISION_MODEL);
// The judge gets its own free-tier quota (a different model from card reading and the agent).
export const JUDGE_DEFAULT = "gemini-3.5-flash";
export const judgeModel = () => modelFor(providerOf("JUDGE_PROVIDER", "gemini"), process.env.JUDGE_MODEL ?? JUDGE_DEFAULT);

/** Context window per provider, for eve's compaction (conservative where the vendor doesn't publish one). */
export function contextWindowFor(provider: Provider): number {
  if (process.env.AGENT_CONTEXT_TOKENS) return Number(process.env.AGENT_CONTEXT_TOKENS);
  return provider === "sarvam" ? 64_000 : provider === "gemini" ? 1_000_000 : 200_000;
}
