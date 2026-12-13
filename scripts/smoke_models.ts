// Smoke test for the configured providers: one tool call + one card read.
//   node --env-file=.env.local scripts/smoke_models.ts <card.jpg>
import { readFileSync } from "node:fs";
import { generateText, tool, stepCountIs } from "ai";
import { z } from "zod";
import { modelFor } from "../agent/lib/models.ts";
import { readCardConsensus } from "../agent/lib/vision.ts";

const m = await modelFor((process.env.SMOKE_PROVIDER as "gemini" | "sarvam" | undefined) ?? "gemini");
const r = await generateText({
  model: m, stopWhen: stepCountIs(3),
  tools: { resolve_date: tool({ description: "Resolve a date phrase", inputSchema: z.object({ phrase: z.string() }), execute: async ({ phrase }) => ({ phrase, date: "2026-12-15" }) }) },
  prompt: "The rep wrote 'sample by 15th'. Call resolve_date with the exact phrase, then tell me the date.",
});
console.log("TOOL CALLS:", r.steps.flatMap((s) => s.toolCalls.map((c) => `${c.toolName}(${JSON.stringify(c.input)})`)), "| reply:", r.text.slice(0, 120));
if (!process.argv[2]) process.exit(0);
const img = new Uint8Array(readFileSync(process.argv[2]!));
const c = await readCardConsensus(img, "image/jpeg");
console.log("CARD:", JSON.stringify({ name: c.read.name, native: c.read.nameNative, company: c.read.company, phones: c.read.phones, emails: c.read.emails }), "| disagreements:", c.disagreements);
