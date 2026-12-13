import { defineAgent } from "eve";
import { agentModel, agentProvider, contextWindowFor } from "../../lib/models.ts";

export default defineAgent({
  // Only the explicit web_fetch tool; no bash, file or provider web-search defaults.
  defaultTools: false,
  description:
    "Research ONE company from its website to decide whether it is a potential BUYER of investment castings / machined parts, " +
    "a COMPETITOR (makes castings/machined parts itself), a SUPPLIER (sells metal, consumables, machines or services to foundries), " +
    "or a SERVICE PROVIDER. Send: company name, website, city, and any phone. Returns a verdict with evidence URLs.",
  // Same routing as the main agent: Sarvam with Gemini fallback live, Gemini in evals.
  modelContextWindowTokens: contextWindowFor(agentProvider()),
  model: await agentModel(),
});
