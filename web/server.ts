// Fair Desk: backend for Neha's dashboard and the rep chat.
//   node --env-file=.env.local web/server.ts        → http://127.0.0.1:2100
// Reads the lead book directly (read-only) and talks to the eve agent ONLY through
// eve's official client, acting as the chosen salesperson. Approvals therefore go
// through eve's own approval policy: the dashboard cannot approve for someone else.

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { Client } from "eve/client";
import { load, tx } from "../agent/lib/store.ts";
import { possibleDuplicatePromises, recordSyncEvent, rejectDraft, editDraft, keepPromises, waivePromise, snoozePromise, leadStage, promiseState, draftExpiresAt } from "../agent/lib/lifecycle.ts";
import { log } from "../agent/lib/store.ts";
import { postFairReport, topLeads } from "../agent/lib/report.ts";
import { allInvariants } from "../agent/lib/integrity.ts";
import { digest } from "../agent/lib/views.ts";
import { TEAM } from "../agent/lib/team.ts";
import { track, visitsPage } from "./visits.ts";
import { bridge, bridgeConfigured, lastSync, recordSync, sheetRows } from "../agent/lib/google_bridge.ts";

const AGENT = process.env.EXPO_AGENT_URL ?? "http://127.0.0.1:2000";
const PORT = Number(process.env.PORT ?? process.env.UI_PORT ?? 2100);
const HOST = process.env.HOST ?? "127.0.0.1";
// Hosted demo: one shared password in front of everything (judges get it with the submission).
const DESK_PASSWORD = process.env.DESK_PASSWORD ?? "";
const DIST = resolve("web/dist");
const PHOTOS = resolve(process.env.EXPO_PHOTOS_DIR ?? "data/runtime/cards");
const FAIR = { name: "Engineering Trade Fair, Pragati Maidan", start: "2026-12-01", end: "2026-12-03", windowDays: 10, stallInr: Number(process.env.STALL_COST_INR ?? 600000) };

const RICH = new Set(["read_card", "record_capture", "log_note", "draft_followup", "log_reply", "book_meeting", "find_slots"]);
const withTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
const clientFor = (rep: string) => new Client({ baseUrl: AGENT, headers: { "x-expo-rep": rep, "x-expo-token": process.env.EXPO_DEMO_TOKEN ?? "dev" } });
type Ev = { type: string; data?: Record<string, any> };

/** Tools called and approvals/questions still open in one eve session. */
async function sessionState(rep: string, sessionId: string) {
  const tools: string[] = [];
  const open = new Map<string, { interactionId: string; sessionId: string; tool: string; prompt: string; input: unknown; kind: string; options: { id: string; label: string }[] }>();
  const callsById = new Map<string, { name: string; input: unknown }>();
  for await (const ev of clientFor(rep).sessions.attach(sessionId).stream({ follow: false })) {
    const e = ev as unknown as Ev;
    if (e.type === "call.requested") {
      tools.push(String(e.data?.capability?.name ?? "?"));
      callsById.set(String(e.data?.callId), { name: String(e.data?.capability?.name ?? "?"), input: e.data?.input ?? null });
    }
    if (e.type === "interaction.opened") {
      const r = e.data?.request ?? {};
      // An approval belongs to a tool call (subject.callId); a question is the ask_question tool.
      const call = e.data?.subject?.callId ? callsById.get(String(e.data.subject.callId)) : undefined;
      open.set(String(e.data?.interactionId), {
        interactionId: String(e.data?.interactionId), sessionId,
        tool: call?.name ?? String(r.kind ?? "question"), kind: String(r.kind ?? ""),
        prompt: String(r.prompt ?? r.title ?? ""), input: call?.input ?? null,
        options: (r.options ?? []).map((o: any) => ({ id: String(o.id ?? o.optionId ?? o.label), label: String(o.label ?? o.id) })),
      });
    }
    if (e.type === "interaction.settled") open.delete(String(e.data?.interactionId));
  }
  return { tools, open: [...open.values()] };
}

// Conversations started from the desk (rep chat), so approvals raised there reach Neha's Today view.
const SESSIONS_FILE = resolve("data/runtime/desk-sessions.json");
const knownSessions = new Set<string>(existsSync(SESSIONS_FILE) ? (JSON.parse(readFileSync(SESSIONS_FILE, "utf8")) as string[]) : []);
const deadSessions = new Set<string>();
function forget(sid: string) {
  if (!knownSessions.delete(sid)) return;
  try { writeFileSync(SESSIONS_FILE, JSON.stringify([...knownSessions].slice(-200))); } catch { /* ignore */ }
}
function remember(sid: string) {
  if (knownSessions.has(sid)) return;
  knownSessions.add(sid);
  mkdirSync(resolve("data/runtime"), { recursive: true });
  writeFileSync(SESSIONS_FILE, JSON.stringify([...knownSessions].slice(-200)));
}

async function openApprovals() {
  const b = load();
  const sessions = [...new Set([...b.outbox.filter((o) => o.status === "draft" && o.sessionId).map((o) => o.sessionId!), ...knownSessions])];
  // In parallel, 4 s each: a conversation from before an agent restart never answers, and must not
  // stall the desk. One that times out is forgotten, so it isn't retried every 10 s.
  const res = await Promise.all(sessions.filter((sid) => !deadSessions.has(sid)).map(async (sid) => {
    try { return (await withTimeout(sessionState("neha", sid), 4000)).open; }
    catch (e) { if ((e as Error).message === "timeout") { deadSessions.add(sid); forget(sid); } return []; }
  }));
  return res.flat();
}

function overview() {
  const b = load();
  const now = new Date().toISOString();
  const report = postFairReport(b, now);
  const inv = allInvariants(b);
  const merges = b.ledger.filter((l) => l.action === "commit_capture" && l.detail.includes("merged into")).map((l) => ({ at: l.at, by: l.actor, detail: l.detail }));
  const checks = b.ledger.filter((l) => l.action.startsWith("integrity")).slice(-50);
  const fairEnd = Date.parse(`${FAIR.end}T18:00:00+05:30`);
  const dayOfWindow = Math.max(0, Math.floor((Date.now() - fairEnd) / 86_400_000));
  return {
    fair: { ...FAIR, dayOfWindow }, now, team: TEAM,
    report, top: topLeads(b, 20, now), digest: digest(b, null, now),
    trust: {
      invariants: inv, merges, proposals: b.proposals,
      checks: { total: checks.length, violations: checks.filter((c) => c.action === "integrity_violation").length, latest: checks.slice(-8).reverse() },
      sendsWithoutApproval: inv.send.length,
      sent: b.outbox.filter((o) => o.status === "sent").length,
    },
    // Derived state the pages share, computed once here so every page agrees.
    stages: Object.fromEntries(b.accounts.map((a) => [a.id, leadStage(b, a.id)])),
    promiseStates: Object.fromEntries(b.commitments.map((c) => [c.id, promiseState(c, now)])),
    promiseDupes: possibleDuplicatePromises(b),
    draftExpiry: Object.fromEntries(b.outbox.filter((o) => o.status === "draft").map((o) => [o.id, draftExpiresAt(o)])),
    book: b,
  };
}

// Desk actions write the same book the agent writes, through the same lifecycle functions.
// Who may act: the promise's rep or the owner, and the sales head for anything.
const REPS = new Set(Object.keys(TEAM));
function deskAction(a: { rep: string; kind: string; id: string; text?: string; subject?: string; until?: string }) {
  if (!REPS.has(a.rep)) throw new Error("unknown rep");
  return tx((b) => {
    if (a.kind === "reject") return rejectDraft(b, a.id, a.rep, a.text?.trim() || "rejected on the desk");
    if (a.kind === "edit") {
      if (!a.text?.trim()) throw new Error("empty message");
      return editDraft(b, a.id, a.rep, a.text, a.subject);
    }
    const c = b.commitments.find((x) => x.id === a.id);
    if (!c) throw new Error(`no promise ${a.id}`);
    const owner = b.accounts.find((x) => x.id === c.accountId)?.ownerId;
    if (a.rep !== "neha" && a.rep !== c.promisedBy && a.rep !== owner) throw new Error("only the rep who promised, the owner or Neha can change this promise");
    if (a.kind === "keep") {
      if (!a.text?.trim()) throw new Error("say what was done (the evidence)");
      return keepPromises(b, [c.id], c.accountId, a.text.trim(), a.rep)[0] ?? c;
    }
    if (a.kind === "waive") return waivePromise(b, c.id, a.rep, a.text ?? "");
    if (a.kind === "snooze") {
      if (!a.until || !/^\d{4}-\d{2}-\d{2}$/.test(a.until)) throw new Error("snooze needs a date");
      return snoozePromise(b, c.id, a.rep, a.until);
    }
    if (a.kind === "reopen") { c.status = "open"; c.snoozedUntil = null; log(b, a.rep, "update_commitment", c.id, "reopened on the desk"); return c; }
    throw new Error(`unknown action ${a.kind}`);
  });
}

// Connection status for the desk header. Telegram is asked server-side (the bot token never
// reaches the browser) and cached for a minute.
let tgCache: { at: number; value: Record<string, unknown> } | null = null;
async function connections() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  let telegram: Record<string, unknown> = { configured: false };
  if (token) {
    // A good answer is cached for a minute; a failure only for 10 s, so a blip clears quickly.
    if (tgCache && Date.now() - tgCache.at < (tgCache.value.live ? 60_000 : 10_000)) telegram = tgCache.value;
    else {
      try {
        const r = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`, { signal: AbortSignal.timeout(6000) });
        const w = ((await r.json()) as { result?: { url?: string; pending_update_count?: number; last_error_message?: string; last_error_date?: number } }).result ?? {};
        const recentError = w.last_error_date && Date.now() / 1000 - w.last_error_date < 600 ? w.last_error_message : undefined;
        telegram = { configured: true, bot: process.env.TELEGRAM_BOT_USERNAME ?? null, live: Boolean(w.url) && !recentError, pending: w.pending_update_count ?? 0, error: recentError ?? null, team: (process.env.TEAM_TELEGRAM_IDS ?? "").split(",").filter(Boolean).length };
      } catch { telegram = { configured: true, bot: process.env.TELEGRAM_BOT_USERNAME ?? null, live: false, error: "Telegram not reachable" }; }
      tgCache = { at: Date.now(), value: telegram };
    }
  }
  const b = load();
  const linked = (process.env.TEAM_TELEGRAM_IDS ?? "").split(",").map((x) => x.split(":")[0]!.trim()).filter((x) => x in TEAM);
  const ls = lastSync();
  const nowMs = Date.now();
  const meetings = b.ledger.filter((l) => l.action === "book_meeting").map((l) => ({ at: l.detail.match(/@ (\S+)/)?.[1] ?? "", accountId: l.subject, onCalendar: /google-calendar/.test(l.detail) })).filter((m) => m.at && Date.parse(m.at) > nowMs).sort((x, y) => x.at.localeCompare(y.at));
  const next = meetings[0] ? { ...meetings[0], account: b.accounts.find((a) => a.id === meetings[0]!.accountId)?.name ?? null } : null;
  return {
    telegram: { ...telegram, linked, unlinked: Object.keys(TEAM).filter((r) => !linked.includes(r)) },
    google: { configured: bridgeConfigured(), lastSync: ls, pending: unsyncedChanges(ls?.at ?? null) },
    calendar: { configured: bridgeConfigured(), next, upcoming: meetings.length },
  };
}

// Changes to the book that the Sheet hasn't seen yet (integrity re-checks don't count).
function unsyncedChanges(since: string | null): number {
  const b = load();
  return b.ledger.filter((l) => !l.action.startsWith("integrity") && l.action !== "stage_capture" && (!since || l.at > since)).length;
}

// Keep the Sheet a true mirror: sync shortly after the book changes (at most every 2 minutes).
async function autoSync() {
  if (!bridgeConfigured()) return;
  const ls = lastSync();
  if (unsyncedChanges(ls?.at ?? null) === 0) return;
  if (ls && Date.now() - Date.parse(ls.at) < 120_000) return;
  try {
    const r = await bridge<{ leads?: number; promises?: number; sheetUrl?: string }>("syncLeads", sheetRows(load()));
    recordSync({ at: new Date().toISOString(), by: "auto", leads: r.leads ?? 0, promises: r.promises ?? 0, sheetUrl: r.sheetUrl ?? ls?.sheetUrl ?? null, ok: r.ok, ...(r.ok ? {} : { error: r.error }) });
  } catch (e) { tx((b) => recordSyncEvent(b, { integration: "sheets", ok: false, actor: "auto", detail: `failed: ${(e as Error).message}` })); /* next tick retries */ }
}
setInterval(() => void autoSync(), 60_000);
// Free hosts put an idle service to sleep and wipe its disk, losing uploaded cards. While deployed,
// ping our own public URL every 10 minutes so the demo stays awake (Render: 750 free hours/month).
if (process.env.RENDER_EXTERNAL_URL) setInterval(() => { void fetch(`${process.env.RENDER_EXTERNAL_URL}/healthz`).catch(() => {}); }, 10 * 60_000);

const MIME: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".woff2": "font/woff2" };
const json = (res: ServerResponse, code: number, body: unknown) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
async function body(req: IncomingMessage) { let raw = ""; for await (const c of req) raw += c; return raw ? JSON.parse(raw) : {}; }

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (DESK_PASSWORD && url.pathname !== "/healthz") {
    const got = Buffer.from(String(req.headers.authorization ?? "").replace(/^Basic /, ""), "base64").toString().split(":").slice(1).join(":");
    if (got !== DESK_PASSWORD) { res.writeHead(401, { "www-authenticate": 'Basic realm="KPC Fair Desk demo (any username)"' }); return res.end("Password required"); }
  }
  if (url.pathname === "/healthz") { res.writeHead(200); return res.end("ok"); }
  if (url.pathname === "/visits") return visitsPage(req, res, url);
  try {
    if (req.method === "POST" && url.pathname === "/api/visit") {
      const { kind, what, tz } = await body(req) as { kind?: string; what?: string; tz?: string };
      const v = track(req, res, kind === "view" ? "view" : "open", String(what ?? ""), undefined, tz);
      if (kind !== "view") track(req, res, "view", String(what ?? ""), v, tz);
      res.writeHead(204); return res.end();
    }
    if (req.method === "GET" && url.pathname === "/api/overview") return json(res, 200, overview());
    if (req.method === "GET" && url.pathname === "/api/approvals") return json(res, 200, { open: await openApprovals() });
    if (req.method === "GET" && url.pathname === "/api/connections") return json(res, 200, await connections());
    if (req.method === "POST" && url.pathname === "/api/sync-sheet") {
      if (!bridgeConfigured()) return json(res, 400, { ok: false, error: "Google bridge not configured" });
      const r = await bridge<{ leads?: number; promises?: number; sheetUrl?: string }>("syncLeads", sheetRows(load()));
      const rec = { at: new Date().toISOString(), by: "neha (desk)", leads: r.leads ?? 0, promises: r.promises ?? 0, sheetUrl: r.sheetUrl ?? lastSync()?.sheetUrl ?? null, ok: r.ok, ...(r.ok ? {} : { error: r.error }) };
      recordSync(rec);
      return json(res, r.ok ? 200 : 502, rec);
    }
    if (req.method === "GET" && url.pathname.startsWith("/api/photo/")) {
      const id = url.pathname.split("/").pop()!.replace(/[^\w-]/g, "");
      for (const ext of [".jpg", ".png"]) {
        const f = join(PHOTOS, id + ext);
        if (existsSync(f)) { res.writeHead(200, { "content-type": MIME[ext]! }); return res.end(readFileSync(f)); }
      }
      return json(res, 404, { error: "no photo" });
    }
    if (req.method === "POST" && url.pathname === "/api/chat") {
      const { rep, sessionId, text, image } = await body(req) as { rep: string; sessionId?: string; text?: string; image?: string };
      track(req, res, image?.startsWith("data:audio") ? "voice note" : image ? "card photo" : "chat", `as ${rep}${text ? `: ${text}` : ""}`);
      const client = clientFor(rep);
      const message = image
        ? [{ type: "text" as const, text: text || "(card photo)" }, { type: "file" as const, mediaType: image.slice(5, image.indexOf(";")), filename: image.startsWith("data:audio") ? `voice-${Date.now()}.wav` : `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`, data: image }]
        : text ?? "";
      // Live progress: with Accept: application/x-ndjson the reply streams one JSON line per real
      // tool step as the agent calls it (read_card, record_capture, ...), then a final "done" line.
      const live = String(req.headers.accept ?? "").includes("application/x-ndjson");
      // A conversation from before an agent restart (or one that was cancelled) may never answer:
      // after 5 s without a reply, start a fresh conversation instead of hanging.
      let sid = sessionId, delivery: Awaited<ReturnType<ReturnType<typeof client.sessions.attach>["send"]>> | undefined, skip = 0;
      if (sid) {
        try {
          skip = live ? (await withTimeout(sessionState(rep, sid), 5000)).tools.length : 0; // steps from earlier turns
          delivery = await withTimeout(client.sessions.attach(sid).send(message), 8000);
        } catch { sid = undefined; skip = 0; }
      }
      if (!sid || !delivery) { const c = await client.sessions.create({ message }); sid = c.session.id; delivery = c.delivery; }
      if (!live) {
        const result = (await delivery.result()) as { status?: string; reply?: string; error?: { message?: string } };
        remember(sid!);
        return json(res, 200, { sessionId: sid, status: result.status, reply: result.reply ?? null, error: result.error?.message ?? null, ...(await sessionState(rep, sid!)) });
      }
      res.writeHead(200, { "content-type": "application/x-ndjson", "cache-control": "no-store", "x-accel-buffering": "no" });
      const write = (o: unknown) => { try { res.write(`${JSON.stringify(o)}\n`); } catch { /* client went away */ } };
      write({ type: "session", sessionId: sid });
      let finished = false;
      const resultP = delivery.result().then((r) => { finished = true; return r as { status?: string; reply?: string; error?: { message?: string } }; });
      const follow = (async () => {
        const it = client.sessions.attach(sid!).stream({ follow: true })[Symbol.asyncIterator]();
        const ended = resultP.then(() => ({ done: true as const, value: undefined }));
        const mine = new Map<string, string>(); let seen = 0;
        while (!finished) {
          const nx = await Promise.race([it.next(), ended]);
          if (nx.done) break;
          const e = nx.value as unknown as Ev;
          if (e.type === "call.requested") {
            seen++;
            if (seen > skip) { const tool = String(e.data?.capability?.name ?? "?"); mine.set(String(e.data?.callId), tool); write({ type: "step", tool, callId: e.data?.callId }); }
          }
          if (e.type === "call.settled" && mine.has(String(e.data?.callId))) {
            // Results the UI shows as live cards (what was read, what was decided, what the policy said).
            const tool = mine.get(String(e.data?.callId));
            const out = RICH.has(tool ?? "") ? (e.data?.output ?? e.data?.result ?? null) : null;
            write({ type: "stepDone", callId: e.data?.callId, outcome: e.data?.outcome, tool, output: out });
          }
        }
        try { await it.return?.(); } catch { /* ignore */ }
      })().catch(() => { /* progress is best effort; the final answer still arrives */ });
      const result = await resultP;
      await Promise.race([follow, new Promise((r) => setTimeout(r, 400))]);
      remember(sid!);
      write({ type: "done", sessionId: sid, status: result.status, reply: result.reply ?? null, error: result.error?.message ?? null, ...(await sessionState(rep, sid!)) });
      return res.end();
    }
    if (req.method === "POST" && url.pathname === "/api/action") {
      const a = await body(req) as { rep: string; kind: string; id: string; text?: string; subject?: string; until?: string; sessionId?: string; interactionId?: string };
      track(req, res, "action", `${a.kind} ${a.id} as ${a.rep}`);
      try {
        const r = deskAction(a);
        // A rejection with a reason also settles the agent's pending approval card, so nothing can send it later.
        if (a.kind === "reject" && a.sessionId && a.interactionId) {
          try { const d = await clientFor(a.rep).sessions.attach(a.sessionId).respond([{ interactionId: a.interactionId, optionId: "deny" } as never]); await d.result(); } catch { /* the book already says rejected; send_followup refuses it */ }
        }
        return json(res, 200, { ok: true, result: r });
      } catch (e) { return json(res, 400, { ok: false, error: (e as Error).message }); }
    }
    if (req.method === "POST" && url.pathname === "/api/respond") {
      const { rep, sessionId, interactionId, optionId, text } = await body(req) as { rep: string; sessionId: string; interactionId: string; optionId?: string; text?: string };
      track(req, res, "answered", `${optionId ?? "text answer"} as ${rep}`);
      const answer = optionId ? { interactionId, optionId } : { interactionId, text: text ?? "" };
      const delivery = await clientFor(rep).sessions.attach(sessionId).respond([answer as never]);
      const result = (await delivery.result()) as { status?: string; reply?: string; error?: { message?: string } };
      return json(res, 200, { sessionId, status: result.status, reply: result.reply ?? null, error: result.error?.message ?? null, ...(await sessionState(rep, sessionId)) });
    }
    if (req.method === "GET" && url.pathname === "/lab") { res.writeHead(200, { "content-type": MIME[".html"]! }); return res.end(readFileSync(resolve("web/lab/index.html"))); }
    // Static app (built by `npm run web:build`)
    let file = join(DIST, url.pathname === "/" ? "index.html" : url.pathname);
    if (!file.startsWith(DIST) || !existsSync(file) || statSync(file).isDirectory()) file = join(DIST, "index.html");
    if (!existsSync(file)) return json(res, 503, { error: "dashboard not built: run npm run web:build" });
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : String(e) });
  }
}).listen(PORT, HOST, () => console.log(`Fair Desk → http://${HOST}:${PORT}  (agent ${AGENT})`));
