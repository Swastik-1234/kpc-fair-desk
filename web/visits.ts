// Who opened the deployed demo, and what they did. Private to the owner: /visits?key=<EXPO_DEMO_TOKEN>.
// No names, no raw IP addresses: each browser gets a random visitor id in a cookie; the network is kept
// only as a short one-way hash, so two people on one office network still show as two visitors.
// Kept in memory, in data/runtime/visits.jsonl, and as one "VISIT" line in the server log (Render's Logs tab).

import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { dirname, resolve } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

type Visit = { at: string; v: string; kind: string; what: string; device: string; net: string };
const FILE = resolve(process.env.VISITS_FILE ?? "data/runtime/visits.jsonl");
const KEY = process.env.VISITS_KEY || process.env.EXPO_DEMO_TOKEN || "dev";
const visits: Visit[] = [];
try { if (existsSync(FILE)) for (const l of readFileSync(FILE, "utf8").split("\n")) if (l.trim()) visits.push(JSON.parse(l)); } catch { /* start fresh */ }

const cookie = (req: IncomingMessage, name: string) => String(req.headers.cookie ?? "").split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

function device(ua: string) {
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "other";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "browser";
  return `${br} · ${os}`;
}

/** Record one event for this browser. Sets the visitor cookie when it is missing; returns the visitor id. */
export function track(req: IncomingMessage, res: ServerResponse | null, kind: string, what: string, known?: string) {
  const ua = String(req.headers["user-agent"] ?? "");
  if (/bot|crawl|spider|preview|headless|monitor/i.test(ua) || cookie(req, "fd_me") === "1") return undefined;
  let v = known ?? cookie(req, "fd_v");
  if (!v || !/^[a-f0-9]{8}$/.test(v)) {
    v = randomBytes(4).toString("hex");
    res?.setHeader("set-cookie", `fd_v=${v}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "").split(",")[0]!.trim();
  const e: Visit = { at: new Date().toISOString(), v, kind, what: what.slice(0, 120), device: device(ua), net: createHash("sha256").update(`fd:${ip}`).digest("hex").slice(0, 6) };
  visits.push(e); if (visits.length > 5000) visits.splice(0, visits.length - 5000);
  try { mkdirSync(dirname(FILE), { recursive: true }); appendFileSync(FILE, JSON.stringify(e) + "\n"); } catch { /* memory and the log still have it */ }
  console.log(`VISIT ${e.at} visitor=${v} ${kind} "${e.what}" ${e.device} net=${e.net}`);
  return v;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** GET /visits?key=… : the owner's page. ?me=1 stops counting this browser. */
export function visitsPage(req: IncomingMessage, res: ServerResponse, url: URL) {
  if (url.searchParams.get("key") !== KEY) {
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" });
    return res.end(`<!doctype html><meta charset=utf-8><title>Not found</title><p style="font:14px system-ui;padding:24px">Not found. Check the key and try the Visitors button again.</p><script>try{localStorage.removeItem("fd:visits-key")}catch(e){}</script>`);
  }
  if (url.searchParams.get("me") === "1") res.setHeader("set-cookie", "fd_me=1; Path=/; Max-Age=31536000; SameSite=Lax");
  if (url.searchParams.get("format") === "json") { res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); return res.end(JSON.stringify(visits)); }
  const by = new Map<string, Visit[]>();
  for (const e of visits) by.set(e.v, [...(by.get(e.v) ?? []), e]);
  const people = [...by.entries()].sort((a, b) => b[1].at(-1)!.at.localeCompare(a[1].at(-1)!.at));
  const acts = visits.filter((e) => e.kind !== "open" && e.kind !== "view").length;
  const day = Date.now() - 864e5;
  const rows = people.map(([v, es]) => {
    const did = es.filter((e) => e.kind !== "open" && e.kind !== "view");
    const seen = [...new Set(es.filter((e) => e.kind === "view").map((e) => e.what))];
    return `<tr><td><b class=mono>#${v}</b><div class=sub>${esc(es[0]!.device)}</div></td><td>${ist(es[0]!.at)}</td><td>${ist(es.at(-1)!.at)}${Date.parse(es.at(-1)!.at) > Date.now() - 5 * 6e4 ? ' <span class=live>now</span>' : ""}</td><td>${es.filter((e) => e.kind === "open").length}</td><td>${seen.map((s) => `<span class=tag>${esc(s)}</span>`).join("") || "<span class=sub>—</span>"}</td><td>${did.length ? did.slice(-6).map((e) => `<div>${esc(e.kind)}: ${esc(e.what)}</div>`).join("") : '<span class=sub>only looked</span>'}</td></tr>`;
  }).join("");
  const feed = visits.slice(-80).reverse().map((e) => `<tr><td class=sub>${ist(e.at)}</td><td class=mono>#${e.v}</td><td>${esc(e.kind)}</td><td>${esc(e.what)}</td></tr>`).join("");
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><meta http-equiv=refresh content=60><title>Visitors · KPC Fair Desk</title>
<style>body{font:14px/1.45 Inter,system-ui,sans-serif;margin:0;padding:24px 16px;background:#fafafa;color:#18181b}main{max-width:1000px;margin:auto}h1{font-size:20px;margin:0 0 4px}.sub{color:#71717a;font-size:12px}.kpis{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}.k{background:#fff;border:1px solid #e4e4e7;border-radius:10px;padding:10px 14px;min-width:120px}.k b{display:block;font-size:22px}table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e4e4e7;border-radius:10px;overflow:hidden;margin-bottom:20px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #f0f0f2;vertical-align:top}th{font-size:12px;color:#71717a;font-weight:500;background:#fafafa}.mono{font-family:ui-monospace,monospace}.tag{display:inline-block;background:#eef2ff;color:#3b5bdb;border-radius:6px;padding:1px 6px;margin:0 4px 4px 0;font-size:12px}.live{background:#dcfce7;color:#15803d;border-radius:6px;padding:1px 6px;font-size:11px}a{color:#3b5bdb}.wrap{overflow-x:auto}</style>
<main><h1>Who opened the demo</h1><div class=sub>Each row is one browser (a random id, no names or IP addresses). Refreshes every minute. Times in IST. <a href="?key=${encodeURIComponent(KEY)}&me=1">Don't count this browser</a> · <a href="?key=${encodeURIComponent(KEY)}&format=json">JSON</a></div>
<div class=kpis><div class=k><b>${by.size}</b><span class=sub>visitors</span></div><div class=k><b>${people.filter(([, es]) => Date.parse(es.at(-1)!.at) > day).length}</b><span class=sub>active in 24 h</span></div><div class=k><b>${visits.filter((e) => e.kind === "open").length}</b><span class=sub>site opens</span></div><div class=k><b>${acts}</b><span class=sub>actions taken</span></div></div>
<div class=wrap><table><thead><tr><th>Visitor</th><th>First seen</th><th>Last seen</th><th>Opens</th><th>Screens viewed</th><th>What they did</th></tr></thead><tbody>${rows || '<tr><td colspan=6 class=sub>Nobody yet.</td></tr>'}</tbody></table></div>
<h1 style="font-size:16px">Latest events</h1><div class=wrap><table><tbody>${feed || '<tr><td class=sub>Nothing yet.</td></tr>'}</tbody></table></div></main>`);
}
