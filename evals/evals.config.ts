import { defineEvalConfig } from "eve/evals";
import { geminiJudge } from "./lib/gemini_judge.ts";
import { mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

// One shared lead book for the eval agent server (it inherits this env).
// Evals run one at a time and each resets the book, so cases never bleed.
const RUNTIME = resolve("data/runtime/eval");

// t.judge(...) runs on Gemini (free tier) via a small decision adapter (see lib/gemini_judge.ts),
// a different model family from the shipped agent (Sarvam), so it never grades its own writing.

export default defineEvalConfig({
  maxConcurrency: 1,
  judge: { model: geminiJudge() as never },
  timeoutMs: 12 * 60_000, // free-tier retries can be slow; Vikram is 7 turns
  async setup() {
    rmSync(RUNTIME, { recursive: true, force: true });
    mkdirSync(RUNTIME, { recursive: true });
    process.env.EXPO_STORE = resolve(RUNTIME, "book.json");
    process.env.EXPO_SENT_DIR = resolve(RUNTIME, "sent");
    process.env.EXPO_EXPORT_DIR = resolve(RUNTIME, "exports");
    process.env.EXPO_SEND_MODE = "dryrun"; // evals never send anything real
    process.env.EXPO_DEMO_TOKEN = "dev";
    // The agent's model in evals is chosen in agent/lib/models.ts (agentProvider): Gemini's
    // free tier unless EVAL_AGENT_PROVIDER=sarvam, keyed on EVE_EVALUATION=1 from eve itself.
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ??= process.env.GEMINI_API_KEY;
    return { runtime: RUNTIME };
  },
});
