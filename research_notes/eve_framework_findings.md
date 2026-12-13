# eve framework findings (read from eve@1.10.0 bundled docs, 2026-12-10)

Package: npm `eve` 1.10.0, "filesystem-first framework for durable backend AI agents", engines node >=24.
Start with `npx eve@latest init <name> --non-interactive` (scaffolds package.json, tsconfig, agent/, AGENTS.md, docs in node_modules/eve/docs).
Local machine: Node 22.20 only, so **Node 24 must be installed first** (user to approve/do).

## Layout
agent/instructions.md · agent/agent.ts (defineAgent: model, approval policy…) · tools/ · skills/ · connections/ (MCP/OpenAPI) · channels/ · subagents/<name>/ · schedules/ · lib/ · sandbox/ · hooks/ · evals/ (*.eval.ts + evals.config.ts at app root).

## Facts that shape the design
1. **Inbound photos go to the model on every call.** Files sent on a channel are copied to `/workspace/.eve/attachments/<hash>/…` and the image bytes (PNG/JPEG/WebP ≤3 MiB) are re-sent on every later model call. → 10 cards in one Telegram chat = 10 images in context each step; this is why per-card isolated reading is not optional.
2. **Subagents can't take local image bytes.** `ctx.agent(name).send()` accepts file parts only as HTTP(S) URLs (no base64/data URLs). Declared subagents have their own sandbox (can't read parent's attachments). → card reading = an isolated vision call inside a tool (reads bytes from sandbox, fresh context per photo, structured output). Subagent is a better fit for company research (Precitech website) and maybe per-account drafting.
3. **Structured child output**: `ctx.agent("x").send(msg, { outputSchema })` → `result().data` typed. Workflow tools can orchestrate.
4. **HITL**: `approval: always()/once()/auto()/policy fn`. Policy returns "user-approval" | "approved" | "denied" | {type:"denied",reason}. **`approval.response` policy decides WHO may approve** (gets responder principalId, e.g. telegram user / slack user) → enforce "only the lead's owner (and Neha for big/conflict accounts) can approve" in code. Agent-wide `approval` in agent.ts can only add gates, never remove them.
5. `ask_question` built-in (opt-in) / `ctx.ask()` → multiple-choice question with buttons (Telegram inline keyboard, Slack). Waits durably for days. → Krishnan's targeted MCQ to Deepak.
6. **Telegram channel**: `telegramChannel({botUsername, uploadPolicy})`, POST /eve/v1/telegram, needs public webhook (deployed URL or tunnel). Private chat: text, captions, photos, documents reach agent. Approvals render as inline buttons. `onMessage` hook → allowlist users + map Telegram user → salesperson. Proactive send from schedules: `to(telegram,{chatId}).send(...)`. **Voice notes are NOT listed** as supported in the Telegram doc (photos/documents only) — needs a spike; fallback: send audio as a document, or custom handling.
7. **Slack channel**: approvals as cards with Approve/Deny; good for Neha.
8. **Schedules**: `defineSchedule({cron, timezone:"Asia/Kolkata", run({to, appAuth})})`. `eve dev` never fires on cadence; trigger via dispatch route while developing. Markdown-form schedules can't wait for approval (session has no channel) → use handler form sending to Telegram/Slack.
9. **Skills**: `agent/skills/<name>/SKILL.md` with description; loaded on demand via eve__skill; `t.calledSkill` in evals.
10. **Connections**: MCP or OpenAPI (Google Sheets/Gmail/Calendar need OAuth; check connections docs before choosing).
11. **Evals**: `eve eval` runs `*.eval.ts` against a real local agent server. `t.send`, `session.sendFile(text, path, mediaType)` to attach a card image, `t.calledTool`, `t.check`, `t.score` (0–1 soft metrics), `t.judge` (LLM judge), `session.requireInteraction` / `respond` for approvals, **tool stubs** to fake Gmail/WhatsApp, `mockModel` for deterministic fixtures, `--strict`, `--repeat`, JUnit/Braintrust reporters. Gates vs soft scores fit our "hard gate: hidden digits must be null; zero sends without approval".
12. Models: string id = Vercel AI Gateway (`AI_GATEWAY_API_KEY`); or provider helpers reading `ANTHROPIC_API_KEY` / `OPENAI_API_KEY`.
13. Tools run in app runtime (not sandbox), can read process.env; return JSON-serialisable; `toModelOutput` to keep big results out of context.

## Open questions to spike
- Telegram voice notes reach the agent? (doc says photos & documents)
- Telegram webhook locally → needs tunnel (ngrok/cloudflared) or deploy.
- Google connections: MCP server availability vs OpenAPI + OAuth; hackathon may prefer local CSV/Sheet fallback.
