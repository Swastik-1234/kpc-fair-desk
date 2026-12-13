import { defineDynamic, defineTool } from "eve/tools";
import { z } from "zod";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { load } from "../lib/store.ts";
import { postFairReport, reportMarkdown } from "../lib/report.ts";
import { repFromPrincipal } from "../lib/team.ts";

// Offered ONLY to the sales head: the report covers every rep's leads and the stall economics.
const report = defineTool({
  description: "Build the post-fair report from the lead book: who came (buyer mix), what they asked for, top 20 leads with owners and promises, follow-up coverage, overdue promises, cost per lead on the stall, competitor intel, suppliers, and lessons for the next fair. Saves a Markdown copy.",
  inputSchema: z.object({}),
  async execute() {
    const r = postFairReport(load());
    const dir = resolve(process.env.EXPO_EXPORT_DIR ?? "data/runtime/exports");
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `post-fair-report-${r.generatedAt.slice(0, 10)}.md`);
    writeFileSync(file, reportMarkdown(r));
    return { ...r, savedTo: file };
  },
});

export default defineDynamic((ctx) => (repFromPrincipal(ctx.session.auth.current ?? null) === "neha" ? report : null));
