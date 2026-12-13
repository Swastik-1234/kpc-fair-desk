import { useState } from "react";
import { api } from "../api.ts";
import { Avatar, Icon, type IconName, useToast } from "../ds.tsx";
import { REPS, REP_NAME, REP_ROLE, ago, downloadCsv, firstName, fmtDateTime } from "../lib/format.ts";
import { href, useData } from "./data.tsx";
import Timeline from "./Timeline.tsx";

/* Workspace settings. Integrations: what each connection is for, its live status, and its sync log
   (Popl, Blinq). Audit log: the three guarantees as numbers that must stay zero, then the full append-only
   ledger with CSV export (Zuant, Sansan usage logs). Team: who is linked where. */

export default function Settings({ section }: { section: "integrations" | "audit" | "team" }) {
  return (
    <div className="page">
      <div className="settings">
        <nav className="stack" style={{ gap: 2 }} aria-label="Settings">
          {([["integrations", "Integrations", "plug"], ["audit", "Audit log", "shield"], ["team", "Team", "people"]] as [typeof section, string, IconName][]).map(([s, l, i]) => <a key={s} href={href({ page: "settings", section: s })} className={`nav ${section === s ? "on" : ""}`}><Icon name={i} />{l}</a>)}
        </nav>
        <div className="stack" style={{ gap: 16 }}>{section === "integrations" ? <Integrations /> : section === "audit" ? <Audit /> : <Team />}</div>
      </div>
    </div>
  );
}

function Integrations() {
  const { d, conn, refresh } = useData();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [only, setOnly] = useState("all");
  if (!d) return null;
  const log = [...(d.book.syncLog ?? [])].reverse();
  const tg = conn?.telegram, g = conn?.google, cal = conn?.calendar;
  const last = (k: string) => log.find((e) => e.integration === k);
  const fails = (k: string) => log.filter((e) => e.integration === k && !e.ok).length;
  const sync = async () => { setBusy(true); try { const r = await api.syncSheet(); toast(`Sheet synced: ${r.leads} leads, ${r.promises} promises`); void refresh(); } catch (e) { toast(`Sheet sync failed: ${String((e as Error).message)}`, "bad"); } finally { setBusy(false); } };
  const LABEL: Record<string, string> = { sheets: "Google Sheet", calendar: "Google Calendar", telegram: "Telegram", email: "Messages" };
  const Row = ({ icon, name, status, tone, purpose, detail, action }: { icon: IconName; name: string; status: string; tone: string; purpose: string; detail: React.ReactNode; action?: React.ReactNode }) => (
    <div className="integ"><span className="integ-logo"><Icon name={icon} size={20} /></span><div><h3>{name}<span className={`badge ${tone}`}><span className="dot" />{status}</span></h3><p>{purpose}</p><div className="small" style={{ marginTop: 8 }}>{detail}</div></div><div>{action}</div></div>
  );
  return (
    <>
      <div className="page-h"><div><h1>Integrations</h1><p>Each connection does one job. Tokens stay on the server; status is checked there.</p></div></div>
      <Row icon="telegram" name="Telegram bot" status={!tg?.configured ? "Not set up" : tg.live ? "Live" : "Needs attention"} tone={!tg?.configured ? "" : tg.live ? "green" : "amber"}
        purpose="How reps send card photos and voice notes from the stall, and get questions, drafts and reminders back. The 09:00 digest goes here too."
        detail={tg?.configured ? <>{tg.live ? <a href={`https://t.me/${tg.bot}`} target="_blank" rel="noreferrer">@{tg.bot}</a> : <span className="late">{tg.error ?? "webhook not set"}</span>} · linked: {tg.linked.length ? tg.linked.map(firstName).join(", ") : "nobody"}{tg.unlinked.length ? ` · not linked: ${tg.unlinked.map(firstName).join(", ")} (they use the rep app)` : ""}{last("telegram") ? ` · last reminder ${ago(last("telegram")!.at)}` : ""}{fails("telegram") ? <span className="late"> · {fails("telegram")} undelivered</span> : null}</> : "Add TELEGRAM_BOT_TOKEN and set the webhook (see README)."} />
      <Row icon="sheet" name="Google Sheet mirror" status={!g?.configured ? "Not set up" : g.lastSync?.ok === false ? "Last sync failed" : "Syncing"} tone={!g?.configured ? "" : g.lastSync?.ok === false ? "red" : "green"}
        purpose="A read-only copy of the lead book for Neha and management. It refreshes itself within two minutes of any change; edits made in the Sheet are overwritten."
        detail={g?.configured ? <>{g.lastSync ? <>last sync {ago(g.lastSync.at)} by {g.lastSync.by} · {g.lastSync.leads} leads, {g.lastSync.promises} promises{g.lastSync.sheetUrl ? <> · <a href={g.lastSync.sheetUrl} target="_blank" rel="noreferrer">open the Sheet</a></> : null}</> : "never synced"}{g.pending ? ` · ${g.pending} change${g.pending === 1 ? "" : "s"} waiting` : " · up to date"}{g.lastSync?.ok === false ? <span className="late"> · {g.lastSync.error}</span> : null}</> : "Add GOOGLE_BRIDGE_URL and GOOGLE_BRIDGE_SECRET (see README)."}
        action={g?.configured ? <button className="btn sm" disabled={busy} onClick={() => void sync()}><Icon name="sync" size={14} />{busy ? "Syncing…" : "Sync now"}</button> : null} />
      <Row icon="calendar" name="Google Calendar" status={cal?.configured ? "Connected" : "Using .ics files"} tone={cal?.configured ? "green" : ""}
        purpose="Real free slots for calls and plant visits, and approved bookings on the team calendar. Buyer invites go out only in live mode; in dry run the booking still goes on our calendar."
        detail={cal?.next ? <>next: <b>{fmtDateTime(cal.next.at)} IST</b> · {cal.next.account}{cal.upcoming > 1 ? ` · ${cal.upcoming - 1} more booked` : ""}</> : "No bookings ahead."} />
      <Row icon="mail" name="Messages (email, WhatsApp)" status={log.some((e) => e.integration === "email") ? "Dry run" : "Dry run"} tone="amber"
        purpose="Approved emails are written to files in dry run (EXPO_SEND_MODE=dryrun), so nothing leaves the building during the demo. WhatsApp goes from the rep's own phone with a wa.me link: no paid templates, no opt-in violations."
        detail={last("email") ? `last send ${ago(last("email")!.at)}: ${last("email")!.detail}` : "Nothing sent yet."} />
      <div className="card">
        <div className="card-h"><h3>Sync log</h3><span className="count">{log.length}</span><span className="seg" style={{ marginLeft: "auto" }}>{["all", "sheets", "calendar", "telegram", "email"].map((k) => <button key={k} className={only === k ? "on" : ""} onClick={() => setOnly(k)}>{k === "all" ? "All" : LABEL[k]}</button>)}</span></div>
        <div className="card-b">{log.filter((e) => only === "all" || e.integration === only).length === 0 ? <div className="muted">Nothing recorded yet.</div> : (
          <div className="log">{log.filter((e) => only === "all" || e.integration === only).slice(0, 50).map((e, i) => <div key={i} className={`log-r ${e.ok ? "" : "bad"}`}><Icon name={e.ok ? "check" : "alert"} size={14} className={e.ok ? "ok-text" : "late"} /><span className="muted">{fmtDateTime(e.at)}</span><span>{LABEL[e.integration]}</span><span className="trunc" title={e.detail}>{e.detail}</span><span className="muted small">{e.actor ?? ""}</span></div>)}</div>
        )}</div>
      </div>
    </>
  );
}

function Audit() {
  const { d } = useData();
  if (!d) return null;
  const t = d.trust;
  const all = [...t.invariants.phone, ...t.invariants.merge, ...t.invariants.send];
  const P = ({ n, title, body }: { n: number; title: string; body: string }) => <div className={`proof ${n === 0 ? "ok" : "bad"}`}><span className="v"><Icon name={n === 0 ? "checkCircle" : "alert"} size={20} />{n}</span><b>{title}</b><p>{body}</p></div>;
  return (
    <>
      <div className="page-h"><div><h1>Audit log</h1><p>Append-only. Every change to the lead book writes a line here, with who did it and why. Phone numbers are redacted.</p></div><div className="right"><button className="btn sm" onClick={() => downloadCsv("fair-desk-audit.csv", ["at", "actor", "action", "subject", "detail"], d.book.ledger.map((l) => [l.at, l.actor, l.action, l.subject, l.detail]))}><Icon name="download" size={14} />Export CSV</button></div></div>
      <div className="proofs">
        <P n={t.invariants.phone.length} title="Hidden digits filled in" body="A masked phone becomes a number only when the rep types it, matching every visible digit." />
        <P n={t.invariants.merge.length} title="Different people merged" body="Automatic merges only on a full mobile or personal email; anything fuzzy is a question for a person." />
        <P n={t.sendsWithoutApproval} title="Sent without approval" body={`${t.sent} sent, each with every required approval on record, and none to anyone who opted out.`} />
        <div className="proof"><span className="v"><Icon name="shield" size={20} />{t.checks.total}</span><b>Integrity checks run</b><p>An eve hook re-reads the book after every card, merge and send, with code separate from the code that wrote it. A violation cancels the agent's turn.</p></div>
      </div>
      {all.length ? <div className="banner red"><Icon name="alert" />{all.join(" · ")}</div> : null}
      <div className="card"><div className="card-h"><h3>Ledger</h3><span className="count">{d.book.ledger.length} entries</span></div><div className="card-b"><Timeline limit={120} /></div></div>
      {t.merges.length ? <div className="card"><div className="card-h"><h3>Every merge, with the key that caused it</h3></div><div className="card-b stack" style={{ gap: 6 }}>{t.merges.map((m, i) => <div key={i} className="row small"><Avatar who={m.by} /><span className="mono trunc">{m.detail.replace(/; account.*$/, "")}</span><span className="muted" style={{ marginLeft: "auto" }}>{ago(m.at)}</span></div>)}</div></div> : null}
    </>
  );
}

function Team() {
  const { d, conn } = useData();
  if (!d) return null;
  const b = d.book;
  return (
    <>
      <div className="page-h"><div><h1>Team</h1><p>Who owns what, and how each person reaches the agent.</p></div></div>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Person</th><th>Role</th><th>Owns</th><th>Open promises</th><th>Telegram</th><th>Approves</th></tr></thead>
        <tbody>{REPS.map((r) => <tr key={r} style={{ cursor: "default" }}>
          <td><span className="row"><Avatar who={r} size="lg" /><b style={{ fontWeight: 500 }}>{REP_NAME[r]}</b></span></td><td>{REP_ROLE[r]}</td>
          <td>{b.accounts.filter((a) => a.ownerId === r).length} companies</td><td>{b.commitments.filter((c) => c.promisedBy === r && c.status === "open").length}</td>
          <td>{conn?.telegram.linked.includes(r) ? <span className="badge green">linked</span> : <span className="badge">rep app</span>}</td>
          <td className="small muted">{r === "neha" ? "Every message for big, export, priced or shared accounts; settles conflicts" : "Messages to their own buyers"}</td>
        </tr>)}</tbody></table></div>
      <div className="muted small">Who may approve is enforced in code (the send policy), not by this page. A rep can't approve as Neha: identity comes from the channel.</div>
    </>
  );
}
