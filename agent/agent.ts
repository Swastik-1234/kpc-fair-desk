import { defineAgent } from "eve";
import { agentModel, agentProvider, contextWindowFor } from "./lib/models.ts";

// Sarvam 105B by default (AGENT_PROVIDER=sarvam), Gemini answers when Sarvam is out of credit (AGENT_FALLBACK).
export default defineAgent({
  // Least privilege: no built-in bash/file/web tools. Card text can carry prompt injection;
  // it must never reach a shell. Only the authored tools in tools/ are exposed.
  defaultTools: false,
  description: "Expo Aftermath: turns trade-fair cards and notes into owned, approved, on-time follow-ups.",
  modelContextWindowTokens: contextWindowFor(agentProvider()),
  model: await agentModel(),
});
