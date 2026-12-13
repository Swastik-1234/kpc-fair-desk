import { Fragment, useState } from "react";
import { api } from "../api.ts";
import { CoLogo, Empty, Icon, Who, useToast } from "../ds.tsx";
import { KIND, REPS, dueLabel, firstName, fmtDate, fmtTime, istDay, istToday, plusDays } from "../lib/format.ts";
import { askAgent, go, useData, type Commitment } from "./data.tsx";

/*
 * Every promise made at the stall, as a task queue (HubSpot tasks) sorted the way Pipedrive's Focus
 * view sorts a day: overdue first, then today, then the week. Each closes only with evidence (kept) or a
 * reason (waived); snoozing hides it until a date or the buyer's next reply. A calendar shows the
 * two weeks ahead with booked calls and visits.
 */

type Bucket = "overdue" | "today" | "week" | "later" | "undated" | "snoozed" | "closed";
const BUCKETS: { id: Bucket; label: string; hint: string }[] = [
  { id: "overdue", label: "Overdue", hint: "Tell the buyer a new date, or close it with what was done." },
  { id: "today", label: "Due today", hint: "Due by end of day, IST." },
  { id: "week", label: "Next 7 days", hint: "Reminders go to the rep on Telegram 2 days before." },
  { id: "later", label: "Later", hint: "Including month windows to confirm with the buyer." },
  { id: "undated", label: "No date", hint: "These are the ones that slip: ask the owner for a date." },
  { id: "snoozed", label: "Snoozed", hint: "Back on the date, or sooner if the buyer replies." },
  { id: "closed", label: "Kept & waived", hint: "Closed with evidence or a reason." },
];

export default function Promises() {
  const { d, refresh } = useData();
  const toast = useToast();
  const [rep, setRep] = useState("all");
  const [show, setShow] = useState<Bucket | null>(null);
  const [act, setAct] = useState<{ id: string; kind: "keep" | "waive" | "snooze" } | null>(null);
  const [text, setText] = useState("");
  if (!d) return null;
  const today = istToday();
  const cs = d.book.commitments.filter((c) => rep === "all" || c.promisedBy === rep);
  const due = (c: Commitment) => c.due ?? c.dueWindow?.to ?? null;
  const bucketOf = (c: Commitment): Bucket => {
    const s = d.promiseStates[c.id];
    if (s === "kept" || s === "waived" || s === "cancelled") return "closed";
    if (s === "overdue" || s === "today" || s === "snoozed" || s === "undated") return s;
    return c.due && (Date.parse(c.due) - Date.parse(today)) / 86_400_000 <= 7 ? "week" : "later";
  };
  const by = (k: Bucket) => cs.filter((c) => bucketOf(c) === k).sort((x, y) => (due(x) ?? "9").localeCompare(due(y) ?? "9"));
  const cur = show ?? (by("overdue").length ? "overdue" : by("today").length ? "today" : "week");
  const list = by(cur);
  const acct = (id: string) => d.book.accounts.find((a) => a.id === id);
  const run = async (c: Commitment, kind: "keep" | "waive" | "snooze", value: string) => {
    try {
      await api.action({ rep: "neha", kind, id: c.id, ...(kind === "snooze" ? { until: value } : { text: value }) });
      toast(kind === "keep" ? `Kept: ${c.what}` : kind === "waive" ? `Waived: ${c.what}` : `Snoozed to ${fmtDate(value)}`, "ok", () => void api.action({ rep: "neha", kind: "reopen", id: c.id }).then(refresh));
      setAct(null); setText(""); void refresh();
    } catch (e) { toast(String((e as Error).message), "bad"); }
  };

  return (
    <div className="page">
      <div className="page-h">
        <div><h1>Promises</h1><p>Every sample, quote, call and visit promised at the stall. Dates are worked out in code from the rep's own words (“by 15th”, “Tue”, “kal”), counted from when the card was photographed.</p></div>
        <div className="right"><span className="seg" role="group" aria-label="Rep">{["all", ...REPS].map((r) => <button key={r} className={rep === r ? "on" : ""} onClick={() => setRep(r)}>{r === "all" ? "Everyone" : firstName(r)}</button>)}</span></div>
      </div>
      <div className="focus" role="tablist" aria-label="When">
        {BUCKETS.map((k) => { const n = by(k.id).length; return <button key={k.id} role="tab" aria-selected={cur === k.id} className={`fcard ${cur === k.id ? "on" : ""} ${k.id === "overdue" && n ? "alarm" : ""}`} onClick={() => setShow(k.id)}><span className="v">{n}</span><span className="l">{k.label}</span></button>; })}
      </div>
      <div className="card">
        <div className="card-h"><h3>{BUCKETS.find((x) => x.id === cur)!.label}</h3><span className="count">{list.length}</span><span className="muted small" style={{ marginLeft: 8 }}>{BUCKETS.find((x) => x.id === cur)!.hint}</span></div>
        {list.length === 0 ? <Empty title={cur === "overdue" ? "Nothing overdue" : "Nothing here"}>{cur === "overdue" ? "Every promise is on time." : null}</Empty> : (
          <table className="tbl" style={{ border: 0 }}>
            <thead><tr><th>Promise</th><th>Buyer</th><th>Promised by</th><th>Due</th><th>From the note</th><th style={{ width: 210 }} /></tr></thead>
            <tbody>{list.map((c) => { const a = acct(c.accountId); const dl = dueLabel(c, today); const st = d.promiseStates[c.id]; return (
              <Fragment key={c.id}>
                <tr onClick={() => go({ page: "company", id: c.accountId })}>
                  <td><span className="badge" style={{ marginRight: 8 }}>{KIND[c.kind] ?? c.kind}</span>{c.what}</td>
                  <td><span className="row"><CoLogo name={a?.name} />{a?.name}</span></td>
                  <td><Who who={c.promisedBy} /></td>
                  <td className={st === "overdue" ? "late" : ""} style={{ whiteSpace: "nowrap" }}>{st === "snoozed" ? <>to {fmtDate(c.snoozedUntil)}<div className="cell-sub">due {dl.main}</div></> : st === "kept" || st === "waived" ? <span className={`badge ${st === "kept" ? "green" : ""}`}>{st}</span> : <>{dl.main}<div className={`cell-sub ${st === "overdue" ? "late" : ""}`}>{dl.sub}</div></>}</td>
                  <td className="cell-sub" style={{ maxWidth: 260 }}><i>“{c.sourceSnippet}”</i>{c.evidence && cur === "closed" ? <div style={{ fontStyle: "normal" }}>{c.evidence}</div> : null}</td>
                  <td onClick={(e) => e.stopPropagation()} style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                    {c.status === "open" ? <>
                      <button className="btn xs" onClick={() => { setAct({ id: c.id, kind: "keep" }); setText(""); }}><Icon name="check" size={12} />Kept</button>{" "}
                      <button className="btn xs ghost" onClick={() => setAct({ id: c.id, kind: "snooze" })}>Snooze</button>
                      <button className="btn xs ghost" onClick={() => { setAct({ id: c.id, kind: "waive" }); setText(""); }}>Waive</button>
                      {st === "overdue" ? <button className="btn xs ghost" title="Draft a new-date note" onClick={() => askAgent({ rep: a?.ownerId ?? c.promisedBy, text: `${a?.name}: "${c.what}" was due ${fmtDate(due(c))}. Draft a short note to the buyer with a new date.`, send: true })}><Icon name="sparkle" size={12} /></button> : null}
                    </> : <button className="btn xs ghost" onClick={() => void api.action({ rep: "neha", kind: "reopen", id: c.id }).then(refresh)}>Reopen</button>}
                  </td>
                </tr>
                {act?.id === c.id ? <tr><td colSpan={6} style={{ background: "var(--bg-subtle)" }} onClick={(e) => e.stopPropagation()}>
                  {act.kind === "snooze" ? <div className="row wrap"><span className="label">Snooze until</span>{([["Tomorrow", 1], ["In 3 days", 3], ["In a week", 7], ["In 2 weeks", 14]] as const).map(([l, n]) => <button key={l} className="chip" onClick={() => void run(c, "snooze", plusDays(today, n))}>{l} <span className="muted">{fmtDate(plusDays(today, n))}</span></button>)}<button className="btn ghost sm" onClick={() => setAct(null)}>Cancel</button></div>
                    : <div className="row"><input className="input" style={{ maxWidth: 420 }} autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={act.kind === "keep" ? "What was done? e.g. quote emailed 11 Dec" : "Why not needed? e.g. buyer said no sample needed"} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) void run(c, act.kind, text); if (e.key === "Escape") setAct(null); }} /><button className={`btn sm ${act.kind === "waive" ? "danger solid" : "primary"}`} disabled={!text.trim()} onClick={() => void run(c, act.kind, text)}>{act.kind === "keep" ? "Mark kept" : "Waive"}</button><button className="btn ghost sm" onClick={() => setAct(null)}>Cancel</button></div>}
                </td></tr> : null}
              </Fragment>); })}</tbody>
          </table>
        )}
      </div>
      <Calendar rep={rep} />
    </div>
  );
}

function Calendar({ rep }: { rep: string }) {
  const { d } = useData();
  if (!d) return null;
  const today = istToday();
  const start = new Date(`${today}T00:00:00Z`); start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  const days = Array.from({ length: 14 }, (_, i) => plusDays(start.toISOString().slice(0, 10), i));
  const b = d.book;
  const name = (id: string) => b.accounts.find((a) => a.id === id)?.name ?? id;
  const open = b.commitments.filter((c) => c.status === "open" && (rep === "all" || c.promisedBy === rep) && d.promiseStates[c.id] !== "snoozed");
  const meetings = b.ledger.filter((l) => l.action === "book_meeting").map((l) => ({ accountId: l.subject, at: l.detail.match(/@ (\S+)/)?.[1] ?? "", title: l.detail.split(" @ ")[0] ?? "Meeting" })).filter((m) => m.at);
  const windows = open.filter((c) => !c.due && c.dueWindow);
  return (
    <div className="card">
      <div className="card-h"><h3>Next two weeks</h3><span className="muted small">Promises on the day they're due, and calls or visits booked on the team calendar</span></div>
      <div className="card-b">
        <div className="cal">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => <div key={x} className="cal-dow">{x}</div>)}
          {days.map((day) => {
            const dueHere = open.filter((c) => c.due === day);
            const mt = meetings.filter((m) => istDay(m.at) === day);
            const dt = new Date(`${day}T00:00:00Z`);
            return (
              <div key={day} className={`cal-d ${day === today ? "today" : ""} ${day < today ? "past" : ""}`}>
                <span className="n">{dt.getUTCDate()}{dt.getUTCDate() === 1 || day === days[0] ? ` ${dt.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}` : ""}</span>
                {mt.map((m, i) => <button key={i} className="ev meet" title={m.title} onClick={() => go({ page: "company", id: m.accountId })}>{fmtTime(m.at)} {name(m.accountId)}</button>)}
                {dueHere.map((c) => <button key={c.id} className={`ev ${day < today ? "late" : ""}`} title={`${c.what} · ${firstName(c.promisedBy)}`} onClick={() => go({ page: "company", id: c.accountId })}>{KIND[c.kind]} · {name(c.accountId)}</button>)}
              </div>
            );
          })}
        </div>
        {windows.length ? <div className="stack" style={{ gap: 6, marginTop: 10 }}>{windows.map((c) => <div key={c.id} className="row small"><span className="badge violet">{dueLabel(c).main}</span>{c.what} · <a href={`#/companies/${c.accountId}`}>{name(c.accountId)}</a><span className="muted">window, to confirm with the buyer</span></div>)}</div> : null}
      </div>
    </div>
  );
}
