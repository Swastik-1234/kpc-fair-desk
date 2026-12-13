import { useEffect, useMemo, useState } from "react";
import { Avatar, CommandPalette, Icon, Kbd, Lightbox, ToastHost, type Cmd, type IconName } from "../ds.tsx";
import { ago, firstName } from "../lib/format.ts";
import { openRep } from "../lib/nav.ts";
import { DataProvider, askAgent, go, href, useData, useRoute, type Route } from "./data.tsx";
import AgentPanel from "./Agent.tsx";
import { useRef } from "react";
import { useToast } from "../ds.tsx";
import Inbox, { inboxItems } from "./Inbox.tsx";
import Home from "./Home.tsx";
import Companies from "./Companies.tsx";
import Company from "./Company.tsx";
import People from "./People.tsx";
import Person from "./Person.tsx";
import Promises from "./Promises.tsx";
import Reports from "./Reports.tsx";
import Settings from "./Settings.tsx";

export default function Desk() {
  return <ToastHost><DataProvider><Shell /></DataProvider></ToastHost>;
}

const NAV: { r: Route; label: string; icon: IconName; key: string }[] = [
  { r: { page: "home" }, label: "Home", icon: "home", key: "h" },
  { r: { page: "inbox" }, label: "Inbox", icon: "inbox", key: "i" },
  { r: { page: "companies" }, label: "Companies", icon: "building", key: "c" },
  { r: { page: "people" }, label: "People", icon: "people", key: "p" },
  { r: { page: "promises" }, label: "Promises", icon: "calendar", key: "t" },
  { r: { page: "reports" }, label: "Reports", icon: "chart", key: "r" },
];

function Shell() {
  const route = useRoute();
  const { d, approvals, conn, offline, agentUp } = useData();
  useLiveFeed();
  const [agentOpen, setAgentOpen] = useState(() => { try { return localStorage.getItem("fd:agent") === "1"; } catch { return false; } });
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? "auto");
  useEffect(() => { try { localStorage.setItem("fd:agent", agentOpen ? "1" : "0"); } catch { /* ignore */ } }, [agentOpen]);
  useEffect(() => { const h = () => setAgentOpen(true); addEventListener("fd:agent", h); return () => removeEventListener("fd:agent", h); }, []);
  useEffect(() => { document.querySelector(".main")?.scrollTo({ top: 0 }); }, [route.page, (route as { id?: string }).id]);

  // "G then a letter" goes to a page (Linear); ⌘J toggles the agent.
  useEffect(() => {
    let armed = 0;
    const k = (e: KeyboardEvent) => {
      if (location.pathname.startsWith("/rep")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") { e.preventDefault(); setAgentOpen((o) => !o); return; }
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest("input, textarea, select, .cmdk")) return;
      if (e.key.toLowerCase() === "g") { armed = Date.now(); return; }
      if (Date.now() - armed > 1200) return;
      armed = 0;
      const n = NAV.find((x) => x.key === e.key.toLowerCase());
      if (n) { e.preventDefault(); e.stopImmediatePropagation(); go(n.r); }
      if (e.key.toLowerCase() === "s") { e.preventDefault(); e.stopImmediatePropagation(); go({ page: "settings", section: "integrations" }); }
    };
    addEventListener("keydown", k, true); return () => removeEventListener("keydown", k, true);
  }, []);

  const items = useMemo(() => (d ? inboxItems(d, approvals) : []), [d, approvals]);
  const overdue = d ? Object.values(d.promiseStates).filter((s) => s === "overdue").length : 0;
  const counts: Record<string, { n: number; alert?: boolean }> = d ? {
    inbox: { n: items.length, alert: items.some((i) => i.kind === "approval" || i.kind === "conflict") },
    companies: { n: d.book.accounts.length }, people: { n: d.book.contacts.length },
    promises: { n: d.book.commitments.filter((c) => c.status === "open").length, alert: overdue > 0 },
  } : {};

  const pickTheme = (t: string) => {
    setTheme(t);
    if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    try { if (t === "auto") localStorage.removeItem("desk:theme"); else localStorage.setItem("desk:theme", t); } catch { /* ignore */ }
  };

  const commands = useMemo<Cmd[]>(() => {
    const out: Cmd[] = [
      ...NAV.map((n) => ({ id: `go-${n.label}`, label: `Go to ${n.label}`, group: "Navigate", icon: n.icon, hint: `G ${n.key.toUpperCase()}`, run: () => go(n.r) })),
      { id: "go-int", label: "Go to Integrations", group: "Navigate", icon: "plug", run: () => go({ page: "settings", section: "integrations" }) },
      { id: "go-audit", label: "Go to Audit log", group: "Navigate", icon: "shield", run: () => go({ page: "settings", section: "audit" }) },
      { id: "a-agent", label: "Ask the agent", group: "Actions", icon: "sparkle", hint: "⌘J", run: () => setAgentOpen(true) },
      { id: "a-sync", label: "Sync the Google Sheet now", group: "Actions", icon: "sync", run: () => askAgent({ rep: "neha", text: "Sync the Google Sheet now.", send: true }) },
      { id: "a-report", label: "Write the post-fair report", group: "Actions", icon: "chart", run: () => askAgent({ rep: "neha", text: "Give me the post-fair report.", send: true }) },
      { id: "a-rep", label: "Open the rep app", group: "Actions", icon: "phone", run: () => openRep() },
      { id: "a-theme", label: "Toggle dark mode", group: "Actions", icon: "moon", run: () => pickTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark") },
    ];
    if (d) {
      for (const a of d.book.accounts) out.push({ id: `co-${a.id}`, label: a.name ?? a.companyDomain ?? a.id, hint: [a.tier === "NOT_A_LEAD" ? "not a lead" : a.tier, a.city].filter(Boolean).join(" · "), group: "Companies", icon: "building", run: () => go({ page: "company", id: a.id }) });
      for (const c of d.book.contacts) out.push({ id: `pe-${c.id}`, label: c.name ?? "Unnamed", hint: d.book.accounts.find((a) => a.id === c.accountId)?.name ?? "", group: "People", icon: "people", run: () => go({ page: "person", id: c.id }) });
    }
    return out;
  }, [d]);

  const active = (r: Route) => route.page === r.page || (r.page === "companies" && route.page === "company") || (r.page === "people" && route.page === "person");
  const tg = conn?.telegram, g = conn?.google, cal = conn?.calendar;
  return (
    <>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden><defs><linearGradient id="fd-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8f9dff" /><stop offset="1" stopColor="#c084fc" /></linearGradient></defs></svg>
      <CommandPalette commands={commands} />
      <Lightbox />
      <div className={`desk ${agentOpen ? "with-agent" : ""}`}>
        <nav className="side" aria-label="Main">
          <div className="side-top">
            <div className="ws"><div className="ws-logo" aria-hidden><svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 4v16M5 12l8-8M9 9l8 11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></div><div><div className="ws-name">KPC Fair Desk</div><div className="ws-sub">Pragati Maidan · Dec 2026</div></div></div>
            <button className="side-search" onClick={() => dispatchEvent(new Event("fd:cmdk"))}><Icon name="search" size={14} />Search<Kbd>⌘K</Kbd></button>
          </div>
          <div className="side-nav">
            <div className="side-group">
              {NAV.map((n) => {
                const c = counts[n.r.page];
                return <a key={n.label} href={href(n.r)} className={`nav ${active(n.r) ? "on" : ""}`} aria-current={active(n.r) ? "page" : undefined} title={`${n.label} · G then ${n.key.toUpperCase()}`}><Icon name={n.icon} />{n.label}{c && c.n ? <span className={`n ${c.alert && n.r.page === "inbox" ? "alert" : ""}`}>{c.n}</span> : null}</a>;
              })}
            </div>
            <div className="side-group">
              <div className="side-label">Agent</div>
              <button className={`nav ${agentOpen ? "on" : ""}`} onClick={() => setAgentOpen((o) => !o)}><Icon name="sparkle" />Ask the agent<span className="n"><Kbd>⌘J</Kbd></span></button>
              <a className="nav" href="/rep" onClick={(e) => { e.preventDefault(); openRep(); }} title="The reps' phone app (opens here, instantly)"><Icon name="phone" />Rep app</a>
            </div>
            <div className="side-group">
              <div className="side-label">Workspace</div>
              <a href={href({ page: "settings", section: "integrations" })} className={`nav ${route.page === "settings" && route.section === "integrations" ? "on" : ""}`}><Icon name="plug" />Integrations</a>
              <a href={href({ page: "settings", section: "audit" })} className={`nav ${route.page === "settings" && route.section === "audit" ? "on" : ""}`}><Icon name="shield" />Audit log{d && (d.trust.invariants.phone.length + d.trust.invariants.merge.length + d.trust.invariants.send.length) ? <span className="n alert">!</span> : null}</a>
              <a href={href({ page: "settings", section: "team" })} className={`nav ${route.page === "settings" && route.section === "team" ? "on" : ""}`}><Icon name="people" />Team</a>
            </div>
          </div>
          <div className="side-foot">
            <SkinPicker />
            <a className={`conn ${!tg?.configured ? "" : tg.live ? "ok" : "warn"}`} href={href({ page: "settings", section: "integrations" })} title={tg?.error ?? undefined}><i /><span>Telegram</span><span>{!tg?.configured ? "off" : tg.live ? `${tg.linked.length} linked` : "check"}</span></a>
            <a className={`conn ${!g?.configured ? "" : g.lastSync?.ok === false ? "bad" : "ok"}`} href={href({ page: "settings", section: "integrations" })}><i /><span>Google Sheet</span><span>{!g?.configured ? "off" : g.lastSync ? ago(g.lastSync.at) : "never"}</span></a>
            <a className={`conn ${cal?.configured ? "ok" : ""}`} href={href({ page: "promises" })}><i /><span>Calendar</span><span>{cal?.upcoming ? `${cal.upcoming} booked` : cal?.configured ? "on" : "off"}</span></a>
            <div className="me">
              <Avatar who="neha" />
              <div className="grow"><div style={{ fontWeight: 500 }}>Neha Bansal</div><div className="muted small">{offline ? "desk offline" : agentUp ? "Sales head" : "agent offline · read-only"}</div></div>
              <button className="btn ghost sm icon" onClick={() => pickTheme(theme === "dark" ? "light" : theme === "light" ? "auto" : "dark")} aria-label={`Theme: ${theme}`} title={`Theme: ${theme}`}><Icon name={theme === "dark" ? "moon" : "sun"} /></button>
            </div>
          </div>
        </nav>

        <main className="main">
          <Topbar route={route} onAgent={() => setAgentOpen((o) => !o)} agentOpen={agentOpen} />
          {offline && !d ? <div className="page"><div className="banner red"><Icon name="alert" />The desk server isn't answering ({offline}). Start it with <span className="mono">npm run desk</span>.</div></div> : null}
          {!d && !offline ? <Loading /> : null}
          {d ? (
            <>
              {!agentUp ? <div style={{ padding: "12px 24px 0" }}><div className="banner"><Icon name="pause" />The agent is offline, so the desk is read-only: approvals, drafting and settling wait until it's back.</div></div> : null}
              <div className="route" key={`${route.page}:${(route as { id?: string }).id ?? ""}:${(route as { section?: string }).section ?? ""}`}>
              {route.page === "home" && <Home items={items} />}
              {route.page === "inbox" && <Inbox items={items} />}
              {route.page === "companies" && <Companies />}
              {route.page === "company" && <Company id={route.id} tab={route.tab} />}
              {route.page === "people" && <People />}
              {route.page === "person" && <Person id={route.id} />}
              {route.page === "promises" && <Promises />}
              {route.page === "reports" && <Reports />}
              {route.page === "settings" && <Settings section={route.section} />}
              </div>
            </>
          ) : null}
        </main>
        <AgentPanel open={agentOpen} onClose={() => setAgentOpen(false)} />
      </div>
    </>
  );
}

function Topbar({ route, onAgent, agentOpen }: { route: Route; onAgent: () => void; agentOpen: boolean }) {
  const { d } = useData();
  const crumbs: { label: string; to?: Route }[] = [];
  if (route.page === "company") { crumbs.push({ label: "Companies", to: { page: "companies" } }, { label: d?.book.accounts.find((a) => a.id === route.id)?.name ?? "Company" }); }
  else if (route.page === "person") { const c = d?.book.contacts.find((x) => x.id === route.id); crumbs.push({ label: "People", to: { page: "people" } }, { label: c?.name ?? "Person" }); }
  else if (route.page === "settings") crumbs.push({ label: "Workspace" }, { label: { integrations: "Integrations", audit: "Audit log", team: "Team" }[route.section] });
  else crumbs.push({ label: NAV.find((n) => n.r.page === route.page)?.label ?? "" });
  useEffect(() => { if (!location.pathname.startsWith("/rep")) document.title = `${crumbs.at(-1)?.label ?? "Fair Desk"} · KPC Fair Desk`; });
  const w = d?.fair;
  return (
    <header className="topbar">
      <div className="crumbs">
        {crumbs.map((c, i) => <span key={i} className="row" style={{ gap: 6 }}>{i ? <span className="sep">/</span> : null}{c.to ? <a href={href(c.to)}>{c.label}</a> : <span className="cur trunc">{c.label}</span>}</span>)}
      </div>
      <div className="right">
        {w ? <span className={`badge ${w.dayOfWindow > 7 ? "red" : w.dayOfWindow > 4 ? "amber" : ""}`} title="Leads cool fast: the follow-up window is the ten days after the fair">Follow-up window · day {Math.max(0, w.dayOfWindow)} of {w.windowDays}</span> : null}
        <button className={`btn sm ${agentOpen ? "" : "primary"}`} onClick={onAgent}><Icon name="sparkle" size={14} />{agentOpen ? "Hide agent" : "Ask agent"}<Kbd>⌘J</Kbd></button>
      </div>
    </header>
  );
}

function Loading() {
  return <div className="page" aria-busy="true"><div className="skel" style={{ width: 220, height: 20 }} /><div className="metrics">{[0, 1, 2, 3].map((i) => <div key={i} className="metric"><div className="skel" style={{ width: "50%" }} /><div className="skel" style={{ height: 22, width: "35%", marginTop: 8 }} /></div>)}</div><div className="skel" style={{ height: 320 }} /></div>;
}


/** Pick the desk's look. Each skin restyles every page; the choice is remembered on this browser. */
const SKINS: { id: string; label: string }[] = [{ id: "", label: "Base" }, { id: "midnight", label: "Midnight" }, { id: "bento", label: "Bento" }, { id: "signal", label: "Signal" }];
function SkinPicker() {
  const [skin, setSkin] = useState(() => document.documentElement.dataset.skin ?? "");
  const pick = (s: string) => {
    setSkin(s);
    if (s) document.documentElement.dataset.skin = s; else delete document.documentElement.dataset.skin;
    try { if (s) localStorage.setItem("fd:skin", s); else localStorage.removeItem("fd:skin"); } catch { /* ignore */ }
  };
  return <div className="skins" role="group" aria-label="Look">{SKINS.map((s) => <button key={s.id || "base"} className={`skin-b s-${s.id || "base"} ${skin === s.id ? "on" : ""}`} onClick={() => pick(s.id)} title={`${s.label} look`}>{s.label}</button>)}</div>;
}

/** Real-time desk: what reps do from the field (a card from Telegram, a reply, a send) pops up here. */
function useLiveFeed() {
  const { d } = useData();
  const toast = useToast();
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!d) return;
    const n = d.book.ledger.length;
    if (seen.current === null) { seen.current = n; return; }
    const fresh = d.book.ledger.slice(seen.current);
    seen.current = n;
    const name = (sub: string) => { const a = d.book.accounts.find((x) => x.id === sub) ?? d.book.accounts.find((x) => x.id === d.book.captures.find((c) => c.id === sub)?.accountId) ?? d.book.accounts.find((x) => x.id === d.book.outbox.find((o) => o.id === sub)?.accountId); return a?.name ?? "a buyer"; };
    for (const e of fresh.slice(-3)) {
      const who = firstName(e.actor);
      if (e.action === "commit_capture") toast(`${who} captured ${name(e.subject)}${/tier (HOT|WARM)/.exec(e.detail)?.[1] ? ` · ${/tier (HOT|WARM)/.exec(e.detail)![1]}` : ""}`);
      else if (e.action === "reply") toast(`${name(e.subject)} replied (logged by ${who})`);
      else if (e.action === "send") toast(`${who} sent the message to ${name(e.subject)}`);
      else if (e.action === "draft" && !/blocked/.test(e.detail)) toast(`New draft to ${name(e.subject)} waiting for approval`);
      else if (e.action === "integrity_violation") toast(`Blocked an unsafe write: ${e.detail.slice(0, 80)}`, "bad");
    }
  }, [d, toast]);
}
