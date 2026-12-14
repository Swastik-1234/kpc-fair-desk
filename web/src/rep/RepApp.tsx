import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api, type ChatResult, type OpenInteraction, type Overview } from "../api.ts";
import { Avatar, CoLogo, FreeAnswer, Icon, Md, Stage, Tier, ToastHost, useToast } from "../ds.tsx";
import { REPS, REP_NAME, firstName, istToday, plusDays, relDays, type Rep } from "../lib/format.ts";
import { openDesk } from "../lib/nav.ts";
import { MomentView, withResult, type Moment } from "../Moments.tsx";

/*
 * The rep's phone (HubSpot / Pipedrive mobile, Popl / Captello scanning). Bottom tabs:
 * Home (Focus: overdue, today, to approve), Scan (camera first, several cards, voice, note; queued
 * offline), Agent (the conversation, with approvals), My leads. Same agent and rules as Telegram.
 */

type Tab = "home" | "scan" | "agent" | "leads";
type Msg = Moment | { kind: "me"; text: string; image?: string; audio?: string } | { kind: "bot"; text: string } | { kind: "ask"; ap: OpenInteraction; done?: string } | { kind: "sys"; text: string };
type Step = { callId: string; tool: string; done?: string };
type Queued = { id: string; rep: Rep; text: string; media?: string; at: string };

const STEP: Record<string, string> = {
  read_card: "Reading the card (two reads)", record_capture: "Recording: duplicates, dates, owner", transcribe_voice_note: "Transcribing the voice note",
  lead_book: "Checking the team's book", draft_followup: "Drafting, then checking the policy", send_followup: "Asking for approval", resolve_conflict: "Asking Neha to settle",
  log_note: "Saving the note", log_reply: "Logging the reply", ask_question: "Preparing a question", update_contact: "Updating the contact", update_commitment: "Updating the promise",
  find_slots: "Checking the calendar", book_meeting: "Preparing the booking", company_researcher: "Researching the company", decide_merge: "Recording the decision",
};
const stepLabel = (t: string) => STEP[t] ?? (/^eve__/.test(t) || t === "read_file" ? "" : "Reading a playbook");

export default function RepApp() { return <ToastHost><App /></ToastHost>; }

function App() {
  const params = new URLSearchParams(location.search);
  const [rep, setRep] = useState<Rep>(() => { const a = params.get("as"); if (a && (REPS as readonly string[]).includes(a)) return a as Rep; try { const s = localStorage.getItem("rep:as"); if (s && (REPS as readonly string[]).includes(s)) return s as Rep; } catch { /* ignore */ } return "anil"; });
  const [tab, setTab] = useState<Tab>(() => (params.get("say") ? "agent" : "home"));
  const [d, setD] = useState<Overview | null>(null);
  const [sessions, setSessions] = useState<Partial<Record<Rep, string>>>({});
  const [logs, setLogs] = useState<Partial<Record<Rep, Msg[]>>>({});
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [queue, setQueue] = useState<Queued[]>(readQueue);
  const [draft, setDraft] = useState(params.get("say") ?? "");
  const sessRef = useRef(sessions); sessRef.current = sessions;
  const busyRef = useRef(false); busyRef.current = busy;
  const toast = useToast();

  const load = useCallback(async () => { try { setD(await api.overview()); } catch { /* offline: keep the last view */ } }, []);
  useEffect(() => { void load(); const t = setInterval(load, 15_000); return () => clearInterval(t); }, [load]);
  useEffect(() => { try { localStorage.setItem("rep:as", rep); } catch { /* ignore */ } if (location.pathname.startsWith("/rep")) document.title = `${firstName(rep)} · Rep app`; }, [rep]);
  useEffect(() => { writeQueue(queue); }, [queue]);

  const push = (r: Rep, ...m: Msg[]) => setLogs((L) => ({ ...L, [r]: [...(L[r] ?? []), ...m] }));
  const after = (r: Rep, res: ChatResult) => {
    if (res.sessionId) setSessions((S) => ({ ...S, [r]: res.sessionId }));
    if (res.reply || res.error) push(r, { kind: "bot", text: res.reply ?? `That didn't work: ${res.error}` });
    for (const ap of res.open) push(r, { kind: "ask", ap });
    // A turn can end with nothing to show (stopped by the loop guard, or the model gave up): say so.
    if (!res.reply && !res.error && !res.open.length) push(r, { kind: "sys", text: `The agent stopped without an answer${res.status && res.status !== "completed" ? ` (${res.status})` : ""}. Nothing was sent. Try again, or say it more specifically.` });
    void load();
  };
  /** One message to the agent. false = never got there (network), so it stays queued. */
  const deliver = async (r: Rep, text: string, media?: string): Promise<boolean> => {
    setBusy(true); setSteps([]);
    try {
      after(r, await api.chatLive({ rep: r, sessionId: sessRef.current[r], text, image: media }, (e) => {
        if (e.type === "session") setSessions((S) => ({ ...S, [r]: e.sessionId }));
        if (e.type === "step" && stepLabel(e.tool)) setSteps((L) => [...L, { callId: e.callId, tool: e.tool }]);
        if (e.type === "stepDone") {
          setSteps((L) => L.map((x) => (x.callId === e.callId ? { ...x, done: e.outcome ?? "completed" } : x)));
          if (e.output) setLogs((L) => ({ ...L, [r]: withResult(L[r] ?? [], e.tool, e.output) as Msg[] }));
        }
      }));
      return true;
    } catch (e) {
      const network = !navigator.onLine || e instanceof TypeError;
      if (!network) push(r, { kind: "sys", text: `The agent couldn't finish that: ${String((e as Error).message ?? e)}` });
      return !network;
    } finally { setBusy(false); setSteps([]); }
  };
  const enqueue = (r: Rep, text: string, media?: string) => setQueue((Q) => [...Q, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, rep: r, text, media, at: new Date().toISOString() }]);
  const send = async (text: string, media?: { image?: string; audio?: string }) => {
    const r = rep;
    push(r, { kind: "me", text, image: media?.image, audio: media?.audio });
    setTab("agent");
    const m = media?.image ?? media?.audio;
    if (!navigator.onLine || queue.length) { enqueue(r, text, m); push(r, { kind: "sys", text: "Saved on this phone. It goes out by itself when the signal is back." }); return; }
    if (!(await deliver(r, text, m))) { enqueue(r, text, m); push(r, { kind: "sys", text: "No signal. Saved on this phone; it goes out by itself." }); }
  };
  // Drain the offline queue in order whenever we're online and idle.
  useEffect(() => {
    const flush = async () => {
      if (busyRef.current || !navigator.onLine) return;
      const next = readQueue()[0]; if (!next) return;
      if (await deliver(next.rep, next.text, next.media)) setQueue((Q) => Q.filter((x) => x.id !== next.id));
    };
    const t = setInterval(() => void flush(), 12_000);
    const on = () => void flush();
    addEventListener("online", on);
    if (queue.length && !busy) void flush();
    return () => { clearInterval(t); removeEventListener("online", on); };
  }, [queue.length, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = async (idx: number, ap: OpenInteraction, optionId: string | null, label: string) => {
    const r = rep;
    setLogs((L) => ({ ...L, [r]: (L[r] ?? []).map((m, i) => (i === idx && m.kind === "ask" ? { ...m, done: label } : m)) }));
    setBusy(true);
    try { after(r, await api.respond({ rep: r, sessionId: ap.sessionId, interactionId: ap.interactionId, ...(optionId ? { optionId } : { text: label }) })); }
    catch (e) { push(r, { kind: "sys", text: String((e as Error).message ?? e) }); } finally { setBusy(false); }
  };
  const ask = (text: string, autoSend = false) => { setTab("agent"); if (autoSend) void send(text); else setDraft(text); };

  const toApprove = d ? d.book.outbox.filter((o) => o.status === "draft" && o.approvers.includes(rep) && !o.approvals.some((a) => a.by === rep)).length : 0;
  const pendingAsks = (logs[rep] ?? []).filter((m) => m.kind === "ask" && !m.done).length;
  const TITLE: Record<Tab, string> = { home: "Today", scan: "Capture", agent: "Agent", leads: "My leads" };
  return (
    <div className="app">
      <header className="app-h">
        <ProfileSwitch rep={rep} onPick={setRep} />
        <div className="grow"><h1>{TITLE[tab]}</h1><div className="app-sub">{queue.length ? <span className="pending"><i />{queue.length} waiting to send{navigator.onLine ? "" : " · offline"}</span> : busy ? <span className="pending"><i />Agent is working</span> : new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</div></div>
        <a href="/#/" className="desk-link" onClick={(e) => { e.preventDefault(); openDesk(); }} title="Back to the desk">Desk<Icon name="chevron" size={14} /></a>
      </header>
      <div className="app-body">
        {tab === "home" ? <Home d={d} rep={rep} ask={ask} reload={load} goScan={() => setTab("scan")} toast={toast} /> : null}
        {tab === "scan" ? <Scan busy={busy} onSend={send} onBatch={async (files) => { const list = [...files].slice(0, 40); for (const f of list) { const img = await shrink(f); push(rep, { kind: "me", text: "", image: img }); enqueue(rep, "(card photo from a batch: read it and record it; ask me only what you must)", img); } push(rep, { kind: "sys", text: `${list.length} card${list.length === 1 ? "" : "s"} queued. They go to the agent one by one; answer its questions as they come.` }); setTab("agent"); }} /> : null}
        {tab === "agent" ? <Chat outbox={d?.book.outbox} log={logs[rep] ?? []} busy={busy} steps={steps} rep={rep} draft={draft} setDraft={setDraft} onSend={(t) => void send(t)} onAnswer={answer} /> : null}
        {tab === "leads" ? <Leads d={d} rep={rep} ask={ask} /> : null}
      </div>
      <nav className="app-nav" aria-label="Sections">
        <button className={tab === "home" ? "on" : ""} onClick={() => setTab("home")}><Icon name="home" size={20} />Home{toApprove ? <span className="dotn">{toApprove}</span> : null}</button>
        <button className={tab === "scan" ? "on" : ""} onClick={() => setTab("scan")}><span className="scan-btn"><Icon name="camera" size={20} /></span>Scan</button>
        <button className={tab === "agent" ? "on" : ""} onClick={() => setTab("agent")}><Icon name="chat" size={20} />Agent{pendingAsks ? <span className="dotn">{pendingAsks}</span> : null}</button>
        <button className={tab === "leads" ? "on" : ""} onClick={() => setTab("leads")}><Icon name="list" size={20} />My leads</button>
      </nav>
    </div>
  );
}

/* ------------------------------------------------------------------ Home: a to-do list for the day (Things / Todoist), quiet until something needs attention */
function Home({ d, rep, ask, reload, toast }: { d: Overview | null; rep: Rep; ask: (t: string, auto?: boolean) => void; reload: () => Promise<void>; goScan: () => void; toast: ReturnType<typeof useToast> }) {
  const [doing, setDoing] = useState<string | null>(null);
  const [ev, setEv] = useState("");
  if (!d) return <div className="stack"><div className="skel" style={{ height: 44 }} /><div className="skel" style={{ height: 220 }} /></div>;
  const b = d.book, today = istToday();
  const mine = b.commitments.filter((c) => c.promisedBy === rep);
  const open = mine.filter((c) => c.status === "open").sort((x, y) => (x.due ?? x.dueWindow?.to ?? "9").localeCompare(y.due ?? y.dueWindow?.to ?? "9"));
  const st = (id: string) => d.promiseStates[id];
  const late = open.filter((c) => st(c.id) === "overdue");
  const upcoming = open.filter((c) => st(c.id) !== "overdue" && st(c.id) !== "snoozed");
  const kept = mine.filter((c) => c.status === "done").length;
  const drafts = b.outbox.filter((o) => o.status === "draft" && o.approvers.includes(rep) && !o.approvals.some((a) => a.by === rep));
  const masked = b.contacts.filter((c) => c.capturedBy.includes(rep) && c.maskedPhones.length && !c.mobiles.length);
  const fresh = b.accounts.filter((a) => a.ownerId === rep && a.tier && a.tier !== "NOT_A_LEAD" && d.stages[a.id]?.stage === "new");
  const name = (id: string) => b.accounts.find((a) => a.id === id)?.name ?? id;
  const keep = async (id: string) => { if (!ev.trim()) return; try { await api.action({ rep, kind: "keep", id, text: ev.trim() }); toast("Done, and noted", "ok", () => void api.action({ rep, kind: "reopen", id }).then(reload)); setDoing(null); setEv(""); void reload(); } catch (e) { toast(String((e as Error).message), "bad"); } };
  // Upcoming, grouped by day the way a person thinks about it.
  const dayKey = (c: (typeof open)[number]) => c.due ?? (c.dueWindow ? `w:${c.dueWindow.from}` : "none");
  const dayLabel = (k: string) => k === "none" ? "No date yet" : k.startsWith("w:") ? "To confirm with the buyer" : k === today ? "Today" : k === plusDays(today, 1) ? "Tomorrow" : new Date(`${k}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
  const groups: [string, typeof open][] = [];
  for (const c of upcoming) { const k = dayKey(c); const g = groups.find((x) => x[0] === k); if (g) g[1].push(c); else groups.push([k, [c]]); }
  const needs = late.length + drafts.length + masked.length;

  const Task = ({ c }: { c: (typeof open)[number] }) => (
    <li className={`task ${doing === c.id ? "open" : ""} ${st(c.id) === "overdue" ? "late" : ""}`}>
      <button className="tick" aria-label={`Mark "${c.what}" done`} onClick={() => { setDoing(doing === c.id ? null : c.id); setEv(""); }} />
      <div className="task-b">
        <div className="task-t">{c.what}</div>
        <div className="task-s">{name(c.accountId)}{st(c.id) === "overdue" ? <span className="late"> · {relDays(c.due ?? c.dueWindow!.to, today)}</span> : null}</div>
        {doing === c.id ? (
          <div className="task-done">
            <input className="input" autoFocus value={ev} onChange={(e) => setEv(e.target.value)} placeholder="What did you do? e.g. emailed the quote" onKeyDown={(e) => { if (e.key === "Enter") void keep(c.id); if (e.key === "Escape") setDoing(null); }} />
            <button className="btn primary sm" disabled={!ev.trim()} onClick={() => void keep(c.id)}>Done</button>
          </div>
        ) : null}
      </div>
      <span className="task-k">{KIND_SHORT[c.kind] ?? ""}</span>
    </li>
  );

  return (
    <>
      <div className={`status ${needs ? "attn" : ""}`}>
        <MiniRing done={kept} total={mine.length} />
        <div className="grow">
          <div className="status-t">{needs ? `${needs} thing${needs === 1 ? "" : "s"} need${needs === 1 ? "s" : ""} you` : "Nothing urgent"}</div>
          <div className="status-s">{kept} of {mine.length} promises kept{fresh.length ? ` · ${fresh.length} new lead${fresh.length === 1 ? "" : "s"} to message` : ""}</div>
        </div>
      </div>

      {late.length ? <section><h3 className="sec late">Overdue</h3><ul className="tasks">{late.map((c) => <Task key={c.id} c={c} />)}</ul></section> : null}

      {drafts.length || masked.length ? (
        <section><h3 className="sec">Waiting for you</h3><ul className="rows">
          {drafts.map((o) => <li key={o.id} className="row-i" onClick={() => ask(`Show me draft ${o.id} to ${name(o.accountId)} so I can approve it.`, true)}><Icon name="send" size={15} /><div className="grow"><div className="task-t">Approve message to {name(o.accountId)}</div><div className="task-s trunc">{o.body.slice(0, 70)}…</div></div><Icon name="chevron" size={15} className="faint" /></li>)}
          {masked.map((c) => <li key={c.id} className="row-i" onClick={() => ask(`${c.name}'s full mobile is `)}><Icon name="phone" size={15} /><div className="grow"><div className="task-t">Confirm {c.name}'s number</div><div className="task-s mask">{c.maskedPhones[0]!.replace(/X/gi, "•")}</div></div><Icon name="chevron" size={15} className="faint" /></li>)}
        </ul></section>
      ) : null}

      {groups.length ? groups.map(([k, list]) => <section key={k}><h3 className="sec">{dayLabel(k)}</h3><ul className="tasks">{list.map((c) => <Task key={c.id} c={c} />)}</ul></section>)
        : !late.length ? <div className="calm"><Icon name="checkCircle" size={22} /><div>No open promises. Scan a card after your next meeting.</div></div> : null}

      {fresh.length ? (
        <section><h3 className="sec">New leads, no message yet</h3><ul className="rows">
          {fresh.map((a) => <li key={a.id} className="row-i" onClick={() => ask(`Draft the follow-up to ${a.name}.`, true)}><Tier tier={a.tier} /><div className="grow task-t">{a.name}</div><span className="link-sm">Draft</span></li>)}
        </ul></section>
      ) : null}

      <p className="tip"><Icon name="chat" size={13} />Buyer replied? Tell the agent, e.g. “Vikram replied, wants the quote Friday”.</p>
    </>
  );
}

const KIND_SHORT: Record<string, string> = { sample: "Sample", quote: "Quote", call: "Call", visit: "Visit", documents: "Docs", meeting: "Meeting" };

function MiniRing({ done, total }: { done: number; total: number }) {
  const r = 15, c = 2 * Math.PI * r, p = total ? done / total : 0;
  return <svg className="mini-ring" viewBox="0 0 36 36" width="36" height="36" aria-label={`${done} of ${total} promises kept`}><circle cx="18" cy="18" r={r} className="mr-bg" /><circle cx="18" cy="18" r={r} className="mr-fg" strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 18 18)" /></svg>;
}

/** The avatar is the profile switch: tap it, pick who you are. */
function ProfileSwitch({ rep, onPick }: { rep: Rep; onPick: (r: Rep) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);
  return (
    <div className="pswitch">
      <button className="pswitch-b" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} title="Switch person"><Avatar who={rep} size="lg" /><Icon name="chevronDown" size={12} /></button>
      {open ? createPortal(<button className="pmenu-scrim" aria-label="Close" onClick={() => setOpen(false)} />, document.body) : null}
      {open ? (
        <div className="pmenu" role="menu">
          <div className="pmenu-h">Signed in as</div>
          {REPS.map((r) => <button key={r} role="menuitemradio" aria-checked={r === rep} className={r === rep ? "on" : ""} onClick={() => { onPick(r); setOpen(false); }}><Avatar who={r} /><span className="grow">{REP_NAME[r]}</span>{r === rep ? <Icon name="check" size={14} /> : null}</button>)}
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Scan (HubSpot scanner, Popl/Blinq: capture first, qualify later) */
function Scan({ busy, onSend, onBatch }: { busy: boolean; onSend: (text: string, media?: { image?: string; audio?: string }) => Promise<void>; onBatch: (f: FileList) => Promise<void> }) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [voice, setVoice] = useState<{ url: string; secs: number; wave: number[] } | null>(null);
  const [note, setNote] = useState("");
  const cam = useRef<HTMLInputElement>(null), many = useRef<HTMLInputElement>(null);
  const rec = useRecorder((v) => setVoice(v));
  const has = photo || voice || note.trim();
  const go = async () => { if (!has) return; const t = note.trim() || (voice ? "(voice note)" : "(card photo)"); const m = photo ? { image: photo } : voice ? { audio: voice.url } : undefined; setPhoto(null); setVoice(null); setNote(""); await onSend(t, m); };

  if (rec.on) return <RecordingSheet secs={rec.secs} levels={rec.levels} onDone={rec.stop} onCancel={rec.cancel} />;
  return (
    <>
      {photo ? (
        <div className="preview"><img src={photo} alt="Card to send" /><button className="x" aria-label="Remove photo" onClick={() => setPhoto(null)}>×</button></div>
      ) : voice ? null : (
        <div className="scan-hero">
          <button className="big" onClick={() => cam.current?.click()} aria-label="Photograph a card"><Icon name="camera" size={28} /></button>
          <b style={{ color: "var(--fg)" }}>Photograph the card</b>
          <span className="small">Flat on the table, all four corners in view. The agent reads it twice and never guesses a hidden digit.</span>
          <div className="scan-opts">
            <button className="scan-opt" onClick={() => many.current?.click()}><Icon name="stack" size={20} />Several cards</button>
            <button className="scan-opt" onClick={() => void rec.start()}><Icon name="mic" size={20} />Voice note</button>
            <button className="scan-opt" onClick={() => document.getElementById("scan-note")?.focus()}><Icon name="note" size={20} />Just a note</button>
          </div>
          {rec.err ? (
            <div className="mic-blocked" role="alert">
              <Icon name="mic" size={16} />
              <div className="grow"><b>Microphone is blocked</b><div className="small">{rec.err}</div></div>
              <button className="btn sm" onClick={() => void rec.start()}>Try again</button>
            </div>
          ) : null}
        </div>
      )}
      {voice ? (
        <div className="voice-chip">
          <VoicePlayer url={voice.url} secs={voice.secs} wave={voice.wave} />
          <div className="vc-actions">
            <button className="btn sm" onClick={() => { setVoice(null); void rec.start(); }}><Icon name="mic" size={13} />Re-record</button>
            <button className="btn sm ghost" onClick={() => setVoice(null)}>Remove</button>
          </div>
        </div>
      ) : null}
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void shrink(f).then(setPhoto); e.target.value = ""; }} />
      <input ref={many} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files?.length) void onBatch(e.target.files); e.target.value = ""; }} />
      <div className="stack" style={{ gap: 6 }}>
        <label className="label" htmlFor="scan-note">{voice ? "Anything to add? (optional)" : "Note: product · quantity · next step"}</label>
        <textarea id="scan-note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder='e.g. "impeller 2k/month, sample by 15th, call Tue". Hindi, Hinglish, Gujarati or Tamil are fine.' />
        <div className="row wrap">{["Hot, wants a quote", "Send catalogue", "Call next week", "Plant visit"].map((x) => <button key={x} className="chip" onClick={() => setNote((n) => (n ? `${n}, ${x.toLowerCase()}` : x))}>{x}</button>)}</div>
      </div>
      <button className="btn primary" style={{ height: 44, borderRadius: 10 }} disabled={!has || busy} onClick={() => void go()}><Icon name="send" size={16} />Send to the agent</button>
      <div className="muted small">No signal in the hall? Send anyway: it waits on this phone and goes out by itself.</div>
    </>
  );
}

/** Full-width recording view: pulsing mic, live waveform from the real input level, big timer, Done / Cancel. */
function RecordingSheet({ secs, levels, onDone, onCancel }: { secs: number; levels: number[]; onDone: () => void; onCancel: () => void }) {
  const t = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div className="rec-sheet" role="dialog" aria-label="Recording a voice note">
      <div className="rec-top"><span className="rec-dot" />Recording<span className="muted small">· max 2:00</span></div>
      <div className="rec-mic"><span className="rec-pulse" style={{ transform: `scale(${1 + (levels.at(-1) ?? 0) * 0.6})` }} /><span className="rec-core"><Icon name="mic" size={30} /></span></div>
      <div className="rec-time" aria-live="polite">{t}</div>
      <div className="wave live" aria-hidden>{levels.map((l, i) => <i key={i} style={{ height: `${Math.max(6, l * 100)}%` }} />)}</div>
      <div className="rec-hint">Say who it was, what they want, how many, and what you promised. Hindi, Hinglish, Gujarati or Tamil are fine.</div>
      <div className="rec-actions">
        <button className="btn rec-cancel" onClick={onCancel}><Icon name="x" size={16} />Cancel</button>
        <button className="btn rec-done" onClick={onDone}><Icon name="check" size={18} />Done</button>
      </div>
    </div>
  );
}

/** The recorded note: play / pause, a waveform that fills as it plays, duration. */
function VoicePlayer({ url, secs, wave }: { url: string; secs: number; wave: number[] }) {
  const a = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);
  const bars = wave.length ? wave : Array.from({ length: 40 }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7)));
  return (
    <div className="vplayer">
      <button className="vp-btn" onClick={() => { const el = a.current!; if (el.paused) void el.play(); else el.pause(); }} aria-label={playing ? "Pause" : "Play"}><Icon name={playing ? "pause" : "play"} size={16} /></button>
      <div className="wave still" aria-hidden>{bars.map((l, i) => <i key={i} className={i / bars.length <= p ? "on" : ""} style={{ height: `${Math.max(10, l * 100)}%` }} />)}</div>
      <span className="mono small">{secs ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : "voice"}</span>
      <audio ref={a} src={url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setP(0); }} onTimeUpdate={(e) => { const el = e.currentTarget; setP(el.duration ? el.currentTime / el.duration : 0); }} hidden />
    </div>
  );
}

/* ------------------------------------------------------------------ Agent chat */
function Chat({ outbox, log, busy, steps, rep, draft, setDraft, onSend, onAnswer }: { outbox?: { id: string; body: string; subject?: string; to: string }[]; log: Msg[]; busy: boolean; steps: Step[]; rep: Rep; draft: string; setDraft: (s: string) => void; onSend: (t: string) => void; onAnswer: (i: number, ap: OpenInteraction, id: string | null, label: string) => void }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [log, steps]);
  return (
    <>
      <div className="chat" aria-live="polite">
        {log.length === 0 && !busy ? <div className="stack"><div className="muted">Ask anything, or tell the agent what happened. It works as <b>{firstName(rep)}</b>: your voice, your buyers.</div><div className="row wrap">{["What's due this week?", "Draft my next follow-up", "Vikram replied: wants the quote Friday"].map((s) => <button key={s} className="chip" onClick={() => onSend(s)}>{s}</button>)}</div></div> : null}
        {log.map((m, i) => {
          if (m.kind === "me") return <div key={i} className="am me">{m.image ? <img src={m.image} alt="card" /> : null}{m.audio ? <audio controls src={m.audio} /> : null}{m.text && !/^\((card photo|voice note)/.test(m.text) ? <div>{m.text}</div> : null}</div>;
          if (m.kind === "bot") return <div key={i} className="am bot"><Md text={m.text.trim()} /></div>;
          if (m.kind === "sys") return <div key={i} className="am sys">{m.text}</div>;
          if (m.kind === "moment") return <MomentView key={i} m={m} outbox={outbox} />;
          const appr = m.ap.kind === "approval" || ["send_followup", "resolve_conflict", "book_meeting"].includes(m.ap.tool);
          const opts = m.ap.options.length ? m.ap.options : appr ? [{ id: "approve", label: "Approve" }, { id: "deny", label: "Decline" }] : [];
          return <div key={i} className={`am-ask ${appr && !m.done ? "appr" : ""}`}><div className="k">{appr ? "Approve to send" : "Question for you"}</div><div className="q">{m.ap.prompt}</div>{m.done ? <div className="muted small"><Icon name="check" size={12} /> {m.done}</div> : opts.length ? <div className="actions">{opts.map((o) => <button key={o.id} disabled={busy} className={`btn sm ${o.id === "approve" ? "primary" : o.id === "deny" ? "danger" : ""}`} onClick={() => onAnswer(i, m.ap, o.id, o.label)}>{o.label}</button>)}</div> : <FreeAnswer disabled={busy} onAnswer={(t) => onAnswer(i, m.ap, null, t)} />}</div>;
        })}
        {busy ? <div className="am-steps">{steps.length === 0 ? <div className="am-step run"><i />Thinking…</div> : steps.map((s, j) => <div key={s.callId} className={`am-step ${s.done ? (s.done === "completed" ? "ok" : "fail") : j === steps.length - 1 ? "run" : "ok"}`}><i>{s.done === "completed" ? "✓" : ""}</i>{stepLabel(s.tool)}</div>)}</div> : null}
        <div ref={end} />
      </div>
      <div className="app-compose agent-compose" style={{ padding: "8px 0 0", borderTop: 0 }}>
        <div className="box">
          <textarea rows={1} value={draft} placeholder="Message the agent…" aria-label="Message" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (draft.trim()) { onSend(draft.trim()); setDraft(""); } } }} />
          <button className="btn primary sm icon" disabled={busy || !draft.trim()} onClick={() => { onSend(draft.trim()); setDraft(""); }} aria-label="Send"><Icon name="send" size={14} /></button>
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ My leads */
function Leads({ d, rep, ask }: { d: Overview | null; rep: Rep; ask: (t: string, auto?: boolean) => void }) {
  if (!d) return <div className="skel" style={{ height: 200 }} />;
  const order = ["settle", "new", "attempting", "connected", "qualified", "disqualified"];
  const mine = d.book.accounts.filter((a) => a.ownerId === rep || a.coOwners.includes(rep)).map((a) => ({ a, st: a.openConflict ? "settle" : d.stages[a.id]?.stage ?? "new" })).sort((x, y) => order.indexOf(x.st) - order.indexOf(y.st));
  if (!mine.length) return <div className="muted">No leads yet. Scan a card to start.</div>;
  return <div className="mlist">{mine.map(({ a, st }) => (
    <div key={a.id} className="mrow">
      <div className="row" style={{ alignItems: "flex-start" }}><CoLogo name={a.name} /><div><div className="t">{a.name}</div><div className="s row" style={{ gap: 6 }}><Tier tier={a.tier} /><Stage stage={st} /></div></div></div>
      <div />
      {st !== "disqualified" && st !== "settle" ? <div className="act"><button className="btn sm" onClick={() => ask(`Draft the next follow-up to ${a.name}.`, true)}><Icon name="sparkle" size={13} />Draft</button><button className="btn sm ghost" onClick={() => ask(`${a.name} replied: `)}>Log reply</button><button className="btn sm ghost" onClick={() => ask(`Find two times next week for a call with ${a.name}.`, true)}>Book call</button></div> : st === "settle" ? <div className="act muted small">Waiting for Neha to settle who leads.</div> : null}
    </div>
  ))}</div>;
}

/* ------------------------------------------------------------------ voice: record 16 kHz WAV (the format Sarvam handled best), with live levels */
function useRecorder(onDone: (v: { url: string; secs: number; wave: number[] }) => void) {
  const [on, setOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const st = useRef<{ ctx: AudioContext; stream: MediaStream; node: ScriptProcessorNode; an: AnalyserNode; chunks: Float32Array[]; timer: number; raf: number; t0: number; all: number[] } | null>(null);
  const teardown = () => { const s = st.current; if (!s) return null; window.clearInterval(s.timer); cancelAnimationFrame(s.raf); s.node.disconnect(); s.stream.getTracks().forEach((t) => t.stop()); void s.ctx.close(); st.current = null; setOn(false); return s; };
  const stop = () => {
    const s = teardown(); if (!s) return;
    const wav = encodeWav(s.chunks, s.ctx.sampleRate, 16000);
    const n = 40, step = Math.max(1, Math.floor(s.all.length / n));
    const wave = Array.from({ length: n }, (_, i) => Math.max(...s.all.slice(i * step, (i + 1) * step), 0.05));
    if (wav.size > 8000) void toDataUrl(wav).then((url) => onDone({ url, secs: Math.round((Date.now() - s.t0) / 1000), wave }));
  };
  const cancel = () => { teardown(); setLevels([]); };
  const start = async () => {
    setErr(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      const ctx = new AudioContext(); const src = ctx.createMediaStreamSource(stream);
      const node = ctx.createScriptProcessor(4096, 1, 1); const an = ctx.createAnalyser(); an.fftSize = 512;
      const chunks: Float32Array[] = []; const all: number[] = [];
      node.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      src.connect(an); src.connect(node); node.connect(ctx.destination);
      const t0 = Date.now();
      const timer = window.setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); setSecs(s); if (s >= 120) stop(); }, 250);
      const buf = new Uint8Array(an.fftSize); let last = 0;
      const tick = (t: number) => {
        if (!st.current) return;
        if (t - last > 70) {
          last = t; an.getByteTimeDomainData(buf);
          let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v - 128) / 128);
          const lvl = Math.min(1, peak * 2.2); all.push(lvl);
          setLevels((L) => [...L.slice(-47), lvl]);
        }
        st.current.raf = requestAnimationFrame(tick);
      };
      st.current = { ctx, stream, node, an, chunks, timer, raf: requestAnimationFrame(tick), t0, all };
      setSecs(0); setLevels([]); setOn(true);
    } catch (e) {
      const name = (e as { name?: string }).name;
      setErr(!navigator.mediaDevices ? "Open this page over https (or localhost) so the browser allows the microphone."
        : name === "NotFoundError" ? "No microphone was found on this device."
        : "Tap the lock or mic icon in the address bar, choose Allow for the microphone, then tap Try again.");
    }
  };
  useEffect(() => () => { teardown(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { on, secs, levels, err, start, stop, cancel };
}

function encodeWav(chunks: Float32Array[], inRate: number, outRate: number): Blob {
  const len = chunks.reduce((n, c) => n + c.length, 0); const all = new Float32Array(len); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const ratio = inRate / outRate, n = Math.floor(len / ratio); const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (p: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(p + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, outRate, true); v.setUint32(28, outRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, all[Math.floor(i * ratio)]!)); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return new Blob([buf], { type: "audio/wav" });
}
const toDataUrl = (b: Blob) => new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });
async function shrink(f: File): Promise<string> {
  try {
    const bmp = await createImageBitmap(f); const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) });
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.86);
  } catch { return toDataUrl(f); }
}
function readQueue(): Queued[] { try { return JSON.parse(localStorage.getItem("rep:queue") ?? "[]") as Queued[]; } catch { return []; } }
function writeQueue(q: Queued[]) {
  try { localStorage.setItem("rep:queue", JSON.stringify(q)); }
  catch { try { localStorage.setItem("rep:queue", JSON.stringify(q.map((x) => ({ ...x, media: undefined, text: `${x.text} (photo too large to keep offline; please resend)` })))); } catch { /* storage full */ } }
}
