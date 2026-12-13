// eve's t.judge() needs an AI SDK *decision* model. Google's decision endpoint
// (POST /decisions) isn't available to free AI Studio keys ("Not Found"), so this
// adapter answers the same questions with ordinary Gemini structured output.
// Supports boolean, score and choice questions, the ones eve's judge asks.

import { generateText, Output } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";

type Text = string | unknown;
type Question =
  | { type: "boolean"; instructions?: Text; criteria?: { true?: Text; false?: Text } }
  | { type: "score"; instructions?: Text; criteria: Text[] }
  | { type: "choice"; instructions?: Text; criteria: Record<string, Text> };
type Part = { type: "text"; text: string } | { type: "json"; value: unknown } | { type: "file"; mediaType: string };

const txt = (v: Text) => (typeof v === "string" ? v : JSON.stringify(v));

export function geminiJudge(modelId = process.env.JUDGE_MODEL ?? "gemini-3.5-flash") {
  return {
    specificationVersion: "v4" as const,
    provider: "google.decision-adapter",
    modelId,
    supportedQuestionTypes: ["boolean", "score", "choice"],
    async doDecide({ state, questions, abortSignal }: { state: Part[]; questions: Record<string, Question>; abortSignal?: AbortSignal }) {
      const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY ?? process.env.GOOGLE_GENERATIVE_AI_API_KEY });
      const material = state.map((p) => (p.type === "text" ? p.text : p.type === "json" ? JSON.stringify(p.value) : `[${p.mediaType} attachment not shown]`)).join("\n\n");
      const entries = Object.entries(questions);
      const spec = entries.map(([id, q]) => {
        if (q.type === "boolean") return `- ${id} (boolean): ${txt(q.instructions)}${q.criteria?.true ? `\n  true means: ${txt(q.criteria.true)}` : ""}${q.criteria?.false ? `\n  false means: ${txt(q.criteria.false)}` : ""}`;
        if (q.type === "score") return `- ${id} (score 0..${q.criteria.length - 1}): ${txt(q.instructions)}\n${q.criteria.map((c, i) => `  ${i} = ${txt(c)}`).join("\n")}`;
        return `- ${id} (choice): ${txt(q.instructions)}\n${Object.entries(q.criteria).map(([k, c]) => `  "${k}" = ${txt(c)}`).join("\n")}`;
      }).join("\n");
      // Judge chain: its own quota first; flash-lite only if that daily quota is spent (recorded in metadata).
      const chain = [modelId, ...(process.env.JUDGE_FALLBACK_MODELS ?? "gemini-flash-lite-latest").split(",").map((x) => x.trim()).filter((x) => x && x !== modelId)];
      let output: { answers: { id: string; reason: string; value: boolean | number | string }[] } | null = null; let usedModel = modelId; let lastErr: unknown;
      for (const id of chain) {
        try {
          ({ output } = await generateText({
        model: google(id),
        temperature: 0,
        maxRetries: 2,
        abortSignal,
        output: Output.object({ schema: z.object({ answers: z.array(z.object({ id: z.string(), reason: z.string(), value: z.union([z.boolean(), z.number(), z.string()]) })) }) }),
        system: "You are a strict evaluator. Judge only what is in the material. For each question give a one-sentence reason first, then the value: true/false for boolean, an integer for score, the option key for choice.",
        prompt: `MATERIAL\n${material}\n\nQUESTIONS\n${spec}`,
          }));
          usedModel = id; break;
        } catch (e) { lastErr = e; if (!/exceeded your current quota|RESOURCE_EXHAUSTED/i.test(String((e as Error).message))) throw e; }
      }
      if (!output) throw lastErr;
      const byId = new Map(output.answers.map((a) => [a.id, a]));
      return {
        answers: Object.fromEntries(entries.map(([id, q]) => {
          const a = byId.get(id);
          if (!a) return [id, { type: "refusal" }];
          if (q.type === "boolean") { const v = a.value === true || /^(true|yes)$/i.test(String(a.value)); return [id, { type: "boolean", probability: v ? 1 : 0 }]; }
          if (q.type === "score") { const n = Math.max(0, Math.min(q.criteria.length - 1, Math.round(Number(a.value) || 0))); return [id, { type: "score", score: n }]; }
          const key = String(a.value).replace(/^"|"$/g, "");
          return [id, Object.prototype.hasOwnProperty.call(q.criteria, key) ? { type: "choice", choice: key } : { type: "refusal" }];
        })),
        warnings: [],
        providerMetadata: { judge: { model: usedModel, reasons: Object.fromEntries(output.answers.map((a) => [a.id, a.reason])) } },
      };
    },
  };
}
