import { useEffect, useRef, useState } from "react";
import { api, type ChatResult, type OpenInteraction } from "../api.ts";
import { Avatar, FreeAnswer, Icon, Kbd, Md } from "../ds.tsx";
import { REPS, firstName, type Rep } from "../lib/format.ts";
import { useData, type AgentAsk } from "./data.tsx";
import { MomentView, withResult, type Moment } from "../Moments.tsx";

/*
 * The agent, docked on the right of the desk (Attio's "Ask Attio", HubSpot's Breeze panel).
 * It works AS a person on the team: drafts use that person's voice, and approvals it raises are
 * answered here by whoever it acts as. The policy in code still decides who may approve.
 * Each real tool step streams in as it happens.
 */

type Msg =
  | Moment
  | { kind: "me"; text: string }
  | { kind: "bot"; text: string }
  | { kind: "ask"; ap: OpenInteraction; done?: string }
  | { kind: "sys"; text: string };
type Step = { callId: string; tool: string; done?: string };

const STEP: Record<string, string> = {
  read_card: "Reading the card (two independent reads)", record_capture: "Recording: duplicates, dates, owner, score", transcribe_voice_note: "Transcribing the voice note",
  lead_book: "Looking up the lead book", draft_followup: "Drafting, then checking the send policy", send_followup: "Requesting approval",
  resolve_conflict: "Asking Neha to settle who leads", log_note: "Saving the note", log_reply: "Logging the buyer's reply", ask_question: "Preparing a question",
  update_contact: "Updating the contact", decide_merge: "Recording the duplicate decision", update_commitment: "Updating the promise", find_slots: "Checking the calendar",
  book_meeting: "Preparing the booking", company_researcher: "Researching the company website", sync_sheet: "Syncing the Google Sheet", export_crm: "Exporting",
  read_file: "Reading a playbook", post_fair_report: "Building the post-fair report",
};
const stepLabel = (t: string) => STEP[t] ?? (/^eve__/.test(t) ? "" : `Using the ${t.replace(/[-_]/g, " ").replace(/\s*playbook$/, "")} playbook`);

export default function AgentPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [rep, setRep] = useState<Rep>("neha");
  const { d } = useData();
  // Kept for the browser session, so a reload doesn't lose a pending question or approval.
  const [sessions, setSessions] = useState<Partial<Record<Rep, string>>>(() => readSS("fd:agent:sessions", {}));
  const [logs, setLogs] = useState<Partial<Record<Rep, Msg[]>>>(() => readSS("fd:agent:logs", {}));
  useEffect(() => { writeSS("fd:agent:sessions", sessions); }, [sessions]);
  useEffect(() => { writeSS("fd:agent:logs", logs); }, [logs]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [ctx, setCtx] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const sessRef = useRef(sessions); sessRef.current = sessions;

  const push = (r: Rep, ...m: Msg[]) => setLogs((L) => ({ ...L, [r]: [...(L[r] ?? []), ...m] }));
  const after = (r: Rep, res: ChatResult) => {
    if (res.sessionId) setSessions((S) => ({ ...S, [r]: res.sessionId }));
    if (res.reply || res.error) push(r, { kind: "bot", text: res.reply ?? `That didn't work: ${res.error}` });
    for (const ap of res.open) push(r, { kind: "ask", ap });
    // A turn can end with nothing to show (stopped by the loop guard, or the model gave up): say so.
    if (!res.reply && !res.error && !res.open.length) push(r, { kind: "sys", text: `The agent stopped without an answer${res.status && res.status !== "completed" ? ` (${res.status})` : ""}. Nothing was sent. Try again, or say it more specifically.` });
    dispatchEvent(new Event("fd:refresh"));
  };
  const send = async (r: Rep, t: string) => {
    if (!t.trim() || busy) return;
    push(r, { kind: "me", text: t.trim() });
    setText(""); setBusy(true); setSteps([]);
    try {
      after(r, await api.chatLive({ rep: r, sessionId: sessRef.current[r], text: t.trim() }, (e) => {
        if (e.type === "session") setSessions((S) => ({ ...S, [r]: e.sessionId }));
        if (e.type === "step" && stepLabel(e.tool)) setSteps((L) => [...L, { callId: e.callId, tool: e.tool }]);
        if (e.type === "stepDone") {
          setSteps((L) => L.map((x) => (x.callId === e.callId ? { ...x, done: e.outcome ?? "completed" } : x)));
          if (e.output) setLogs((L) => ({ ...L, [r]: withResult(L[r] ?? [], e.tool, e.output) as Msg[] }));
        }
      }));
    } catch (e) { push(r, { kind: "sys", text: `The agent isn't reachable right now (${String((e as Error).message ?? e)}).` }); }
    finally { setBusy(false); setSteps([]); }
  };
  const answer = async (idx: number, ap: OpenInteraction, optionId: string | null, label: string) => {
    const r = rep;
    setLogs((L) => ({ ...L, [r]: (L[r] ?? []).map((m, i) => (i === idx && m.kind === "ask" ? { ...m, done: label } : m)) }));
    setBusy(true);
    try { after(r, await api.respond({ rep: r, sessionId: ap.sessionId, interactionId: ap.interactionId, ...(optionId ? { optionId } : { text: label }) })); }
    catch (e) { push(r, { kind: "sys", text: String((e as Error).message ?? e) }); }
    finally { setBusy(false); }
  };

  // Opened from a button anywhere on the desk: act as that person, and usually send straight away.
  useEffect(() => {
    const h = (e: Event) => {
      const a = (e as CustomEvent<AgentAsk>).detail;
      const r = (REPS as readonly string[]).includes(a.rep) ? (a.rep as Rep) : "neha";
      setRep(r); setCtx(a.context ?? null);
      if (a.send) void send(r, a.text); else { setText(a.text); setTimeout(() => taRef.current?.focus(), 50); }
    };
    addEventListener("fd:agent", h); return () => removeEventListener("fd:agent", h);
  });
  useEffect(() => { logRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [logs, steps, rep]);
  if (!open) return null;
  const log = logs[rep] ?? [];

  return (
    <aside className="agent" aria-label="Agent">
      <div className="agent-h">
        <Icon name="sparkle" />
        <b>Agent</b>
        <span className="muted small">acting as</span>
        <span className="seg" role="group" aria-label="Act as">{REPS.map((r) => <button key={r} className={rep === r ? "on" : ""} onClick={() => setRep(r)} title={`Act as ${firstName(r)}`}>{firstName(r)}</button>)}</span>
        <button className="btn ghost sm icon" style={{ marginLeft: "auto" }} onClick={() => { setSessions((S) => ({ ...S, [rep]: undefined })); setLogs((L) => ({ ...L, [rep]: [] })); }} aria-label="New conversation" title="New conversation"><Icon name="plus" /></button>
        <button className="btn ghost sm icon" onClick={onClose} aria-label="Close the agent panel"><Icon name="x" /></button>
      </div>
      <div className="agent-log" ref={logRef} aria-live="polite">
        {log.length === 0 && !busy ? (
          <div className="stack">
            <div className="row"><Avatar who={rep} size="lg" /><div><b>Working as {firstName(rep)}</b><div className="muted small">Drafts use {firstName(rep)}'s voice. Anything outbound waits for the right approver.</div></div></div>
            {ctx ? <div className="muted small">Context: {ctx}</div> : null}
            <div className="suggest">
              {(rep === "neha" ? ["Which leads need me today?", "Who hasn't been contacted yet?", "Show the post-fair report", "Sync the Google Sheet"] : ["What's on my plate today?", "Draft my next follow-up", "Which of my promises are due this week?"]).map((s) => <button key={s} className="chip" onClick={() => void send(rep, s)}>{s}</button>)}
            </div>
          </div>
        ) : null}
        {log.map((m, i) => {
          if (m.kind === "me") return <div key={i} className="am me">{m.text}</div>;
          if (m.kind === "bot") return <div key={i} className="am bot"><Md text={m.text.trim()} /></div>;
          if (m.kind === "sys") return <div key={i} className="am sys">{m.text}</div>;
          if (m.kind === "moment") return <MomentView key={i} m={m} outbox={d?.book.outbox} />;
          const appr = m.ap.kind === "approval" || ["send_followup", "resolve_conflict", "book_meeting"].includes(m.ap.tool);
          const opts = m.ap.options.length ? m.ap.options : appr ? [{ id: "approve", label: "Approve" }, { id: "deny", label: "Decline" }] : [];
          return (
            <div key={i} className={`am-ask ${appr && !m.done ? "appr" : ""}`}>
              <div className="k">{appr ? (m.ap.tool === "book_meeting" ? "Booking needs approval" : m.ap.tool === "resolve_conflict" ? "Needs Neha's decision" : "Approve to send") : "Question"}</div>
              <div className="q">{m.ap.prompt}</div>
              {m.done ? <div className="muted small"><Icon name="check" size={13} /> {m.done}</div> : (
                opts.length ? <div className="actions">{opts.map((o) => <button key={o.id} disabled={busy} className={`btn sm ${o.id === "approve" ? "primary" : o.id === "deny" ? "danger" : ""}`} onClick={() => void answer(i, m.ap, o.id, `${o.label} · ${firstName(rep)}`)}>{o.label}</button>)}</div> : <FreeAnswer disabled={busy} onAnswer={(t) => void answer(i, m.ap, null, t)} />
              )}
            </div>
          );
        })}
        {busy ? (
          <div className="am-steps">
            {steps.length === 0 ? <div className="am-step run"><i />Thinking…</div> : steps.map((s, j) => (
              <div key={s.callId} className={`am-step ${s.done ? (s.done === "completed" ? "ok" : "fail") : j === steps.length - 1 ? "run" : "ok"}`}><i>{s.done === "completed" ? "✓" : ""}</i>{stepLabel(s.tool)}{s.done && s.done !== "completed" ? <span className="faint"> · {s.done === "rejected" ? "waiting for approval" : "didn't work"}</span> : null}</div>
            ))}
          </div>
        ) : null}
      </div>
      <div className="agent-compose">
        <div className="box">
          <textarea ref={taRef} rows={1} value={text} placeholder={`Ask or tell the agent, as ${firstName(rep)}…`} aria-label="Message the agent"
            onChange={(e) => { setText(e.target.value); e.target.style.height = "auto"; e.target.style.height = `${e.target.scrollHeight}px`; }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(rep, text); } }} />
          <button className="btn primary sm icon" disabled={busy || !text.trim()} onClick={() => void send(rep, text)} aria-label="Send"><Icon name="send" size={14} /></button>
        </div>
        <div className="faint small"><Kbd>↵</Kbd> send · <Kbd>⇧</Kbd><Kbd>↵</Kbd> new line · nothing reaches a buyer without approval</div>
      </div>
    </aside>
  );
}

function readSS<T>(k: string, d: T): T { try { const v = sessionStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } }
function writeSS(k: string, v: unknown) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } }
