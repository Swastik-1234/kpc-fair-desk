import { useMemo, useState } from "react";
import { api } from "../api.ts";
import { Avatar, CardThumb, CoLogo, Empty, Icon, Stage, Tier, Who, useToast, zoom } from "../ds.tsx";
import { CATEGORY, KIND, ago, dueLabel, firstName, fmtDate, inr, istDay, istToday, plusDays } from "../lib/format.ts";
import { askAgent, go, href, useData, type Account, type Capture, type Commitment, type Contact, type Ledger, type Outbox } from "./data.tsx";
import Timeline from "./Timeline.tsx";

/*
 * A company, as a record page. Attio/HubSpot anatomy: identity, actions and every field (each one saying
 * where it came from) on the left; tabs on the right. Sansan adds the org tree (who we met there, who on our
 * side knows them, who we haven't met) and contact frequency over time.
 */

type Model = { a: Account; people: Contact[]; caps: Capture[]; promises: Commitment[]; msgs: Outbox[]; ids: Set<string>; events: Ledger[]; met: { rep: string; first: string; n: number }[]; meetings: { at: string; detail: string }[] };
type Tab = "overview" | "activity" | "cards" | "promises" | "messages";
const STAGE_STEPS = [{ id: "new", label: "New" }, { id: "attempting", label: "Attempting" }, { id: "connected", label: "Connected" }, { id: "qualified", label: "Meeting booked" }];

export default function Company({ id, tab: tab0 }: { id: string; tab?: string }) {
  const { d } = useData();
  const tab = (["overview", "activity", "cards", "promises", "messages"].includes(tab0 ?? "") ? tab0 : "overview") as Tab;
  const m = useMemo<Model | null>(() => {
    if (!d) return null;
    const b = d.book, a = b.accounts.find((x) => x.id === id);
    if (!a) return null;
    const people = b.contacts.filter((c) => c.accountId === a.id);
    const caps = b.captures.filter((c) => c.accountId === a.id).sort((x, y) => x.capturedAt.localeCompare(y.capturedAt));
    const promises = b.commitments.filter((c) => c.accountId === a.id);
    const msgs = b.outbox.filter((o) => o.accountId === a.id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
    const ids = new Set([a.id, ...people.map((p) => p.id), ...caps.map((c) => c.id), ...msgs.map((x) => x.id), ...promises.map((c) => c.id)]);
    const events = b.ledger.filter((l) => ids.has(l.subject) && !l.action.startsWith("integrity") && l.action !== "stage_capture" && l.action !== "capture_time");
    const met = [...new Set(caps.map((c) => c.capturedBy))].map((rep) => ({ rep, first: caps.find((c) => c.capturedBy === rep)!.capturedAt, n: caps.filter((c) => c.capturedBy === rep).length }));
    const meetings = b.ledger.filter((l) => l.action === "book_meeting" && l.subject === a.id).map((l) => ({ at: l.detail.match(/@ (\S+)/)?.[1] ?? l.at, detail: l.detail }));
    return { a, people, caps, promises, msgs, ids, events, met, meetings };
  }, [d, id]);
  if (!d) return null;
  if (!m) return <div className="page"><Empty icon="building" title="This company isn't in the book">It may have been merged into another record. <a href="#/companies">Back to Companies</a></Empty></div>;
  const { a } = m;
  const st = a.openConflict ? "settle" : d.stages[a.id]?.stage ?? "new";
  const owner = a.ownerId ?? "neha";
  const open = m.promises.filter((c) => c.status === "open");
  const setTab = (t: Tab) => { location.hash = href({ page: "company", id, tab: t === "overview" ? undefined : t }); };
  const outbound = st !== "disqualified" && !m.people.every((p) => p.doNotContact);

  return (
    <div className="rec">
      <aside className="rec-side">
        <div className="rec-id">
          <CardThumb captureId={m.caps.find((c) => c.source === "photo")?.id} name={a.name} size="lg" />
          <div><h1>{a.name ?? a.companyDomain ?? "Unnamed company"}</h1><div className="sub">{[a.city, a.website ?? a.companyDomain].filter(Boolean).join(" · ")}</div></div>
          <div className="row wrap"><span className={`badge ${a.category === "export_buyer" || a.isEu ? "violet" : a.category === "buyer" ? "blue" : a.category.startsWith("competitor") ? "red" : a.category === "supplier" ? "amber" : ""}`}>{CATEGORY[a.category]}</span><Tier tier={a.tier} /><Stage stage={st} />{a.doNotQuote ? <span className="badge red">Do not quote</span> : null}{a.isEu ? <span className="badge outline">EU · opt-out line</span> : null}</div>
          {outbound ? (
            <div className="rec-actions">
              <button className="btn primary sm" onClick={() => askAgent({ rep: owner, text: `Draft the next follow-up to ${a.name}.`, send: true, context: a.name ?? undefined })}><Icon name="sparkle" size={14} />Draft follow-up</button>
              <button className="btn sm" onClick={() => askAgent({ rep: owner, text: `Find two times next week for a call with ${a.name}.`, send: true, context: a.name ?? undefined })}><Icon name="calendar" size={14} />Book a call</button>
              <button className="btn sm" onClick={() => askAgent({ rep: owner, text: `${a.name} replied: `, context: `Log what ${a.name} said` })}><Icon name="chat" size={14} />Log reply</button>
            </div>
          ) : <div className="muted small">{d.stages[a.id]?.because}: no sales follow-up.</div>}
        </div>
        <div>
          <div className="section-h">Details</div>
          <div className="attrs">
            <div className="attr"><span>Owner</span><span><Who who={owner} />{a.coOwners.length ? <span className="muted"> + {a.coOwners.map(firstName).join(", ")}</span> : null}</span></div>
            <div className="attr"><span>Est. value</span><span>{a.estAnnualInr ? <><span className="mono">{inr(a.estAnnualInr.low)}–{inr(a.estAnnualInr.high)}</span>/yr<div className="muted small">{a.estAnnualInr.working}</div></> : <span className="faint">No volume stated</span>}</span></div>
            <div className="attr"><span>Category</span><span>{CATEGORY[a.category]}{a.categoryEvidence.length ? <div className="muted small">because {a.categoryEvidence.join("; ")}</div> : null}</span></div>
            <div className="attr"><span>Stage</span><span>{d.stages[a.id]?.because}</span></div>
            <div className="attr"><span>Last message</span><span>{a.lastSentAt ? ago(a.lastSentAt) : <span className="faint">None yet</span>}</span></div>
            <div className="attr"><span>Buyer replied</span><span>{a.lastReplyAt ? ago(a.lastReplyAt) : <span className="faint">Not yet</span>}</span></div>
            {a.gstin ? <div className="attr"><span>GSTIN</span><span className="mono">{a.gstin}<span className="prov ok">✓ checksum</span></span></div> : null}
            {a.landlines.length ? <div className="attr"><span>Board line</span><span className="mono">{a.landlines.join(", ")}</span></div> : null}
          </div>
        </div>
        <div>
          <div className="section-h">Why {a.tier === "NOT_A_LEAD" ? "not a lead" : a.tier?.toLowerCase() ?? "unscored"}</div>
          <div className="stack" style={{ gap: 4 }}>{a.scoreReasons.map((r) => { const x = r.match(/^([+-]\d+)\s+(.*)$/); return <div key={r} className="row small" style={{ alignItems: "baseline" }}><b className="mono" style={{ width: 30, color: x?.[1]?.startsWith("-") ? "var(--red-text)" : "var(--green-text)" }}>{x?.[1] ?? "·"}</b><span className="grow">{x?.[2] ?? r}</span></div>; })}</div>
        </div>
      </aside>

      <section className="rec-main">
        <nav className="tabs" role="tablist">
          {([["overview", "Overview"], ["activity", "Activity"], ["cards", `Cards`, m.caps.length], ["promises", "Promises", open.length], ["messages", "Messages", m.msgs.length]] as [Tab, string, number?][]).map(([t, l, n]) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{l}{n ? <span className="count">{n}</span> : null}</button>)}
        </nav>
        <div className="rec-body">
          {tab === "overview" ? <Overview m={m} st={st} /> : null}
          {tab === "activity" ? <Timeline ids={m.ids} /> : null}
          {tab === "cards" ? (m.caps.length ? m.caps.map((c) => <CardEvidence key={c.id} cap={c} />) : <Empty icon="camera" title="No card yet" />) : null}
          {tab === "promises" ? <PromiseList promises={m.promises} showAll /> : null}
          {tab === "messages" ? <Messages msgs={m.msgs} /> : null}
        </div>
      </section>
    </div>
  );
}

function Overview({ m, st }: { m: Model; st: string }) {
  const { d } = useData();
  const a = m.a, today = istToday();
  const first = m.caps[0];
  const asks = [...new Set(m.caps.flatMap((c) => c.signals?.productAsks ?? []))];
  const qty = m.caps.find((c) => c.signals?.monthlyQty)?.signals?.monthlyQty;
  const sent = m.msgs.filter((o) => o.status === "sent");
  const open = m.promises.filter((c) => c.status === "open");
  const stIdx = STAGE_STEPS.findIndex((s) => s.id === st);
  // Contact frequency (Sansan): touches per day since the fair: cards, notes, messages, replies, meetings.
  const days = Array.from({ length: 14 }, (_, i) => plusDays(today, i - 13));
  const touch = (day: string) => m.events.filter((e) => istDay(e.at) === day && ["commit_capture", "log_note", "send", "reply", "book_meeting"].includes(e.action)).length;
  const counts = days.map(touch); const max = Math.max(1, ...counts);
  return (
    <>
      {st !== "disqualified" && st !== "settle" ? <div className="stages" aria-label="Stage">{STAGE_STEPS.map((s, i) => <div key={s.id} className={i < stIdx ? "done" : i === stIdx ? "on" : ""}><i /><span>{s.label}</span></div>)}</div> : null}
      {st === "settle" ? <div className="banner red"><Icon name="pause" />Two reps promised this buyer different things. Every message is on hold until Neha decides who leads. <a href="#/inbox" style={{ marginLeft: "auto" }}>Settle in Inbox</a></div> : null}
      <div className="summary">
        <p>
          {first ? <>Met by <b>{firstName(first.capturedBy)}</b> on {fmtDate(first.capturedAt)}{m.caps.length > 1 ? ` (${m.caps.length} cards from ${m.met.length} rep${m.met.length === 1 ? "" : "s"})` : ""}. </> : null}
          {asks.length ? <>Asked about <b>{asks.join(", ")}</b>{qty ? <>, about <b>{qty.toLocaleString("en-IN")} pieces a month</b></> : null}. </> : null}
          {sent.length ? <>{sent.length} message{sent.length === 1 ? "" : "s"} sent, the last {ago(sent[0]!.sentAt ?? sent[0]!.createdAt)}. </> : <>No message has gone out yet. </>}
          {a.lastReplyAt ? <>The buyer replied {ago(a.lastReplyAt)}. </> : null}
          {open.length ? <>{open.length} promise{open.length === 1 ? " is" : "s are"} open{open.some((c) => d!.promiseStates[c.id] === "overdue") ? <>, <span className="late">some overdue</span></> : null}.</> : null}
        </p>
        <div className="meta"><Icon name="file" size={12} />Built from the lead book's records, not written by a model</div>
      </div>
      <div className="highlights">
        <div className="hl"><span className="l">Estimated value</span><span className="v mono">{a.estAnnualInr ? `${inr(a.estAnnualInr.low)}–${inr(a.estAnnualInr.high)}` : "—"}</span></div>
        <div className="hl"><span className="l">Open promises</span><span className="v">{open.length}</span></div>
        <div className="hl"><span className="l">Messages sent</span><span className="v">{sent.length}</span></div>
        <div className="hl"><span className="l">People met</span><span className="v">{m.people.length}</span></div>
      </div>
      <div>
        <div className="section-h">Open promises</div>
        <PromiseList promises={open} />
      </div>
      <div className="rgrid" style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)" }}>
        <div>
          <div className="section-h">People at {a.name}<span className="faint" style={{ textTransform: "none", fontWeight: 400 }}>· who on our side knows them</span></div>
          <div className="orgtree">
            <div className="ot-co"><CoLogo name={a.name} />{a.name}</div>
            <div className="ot-people">
              {m.people.length === 0 ? <div className="muted small">No named person on the card. We reach them through the board line, and never invent a name.</div> : m.people.map((p) => <OrgPerson key={p.id} p={p} />)}
            </div>
          </div>
        </div>
        <div>
          <div className="section-h">Contact frequency · last 14 days</div>
          <div className="freq" aria-label="Touches per day">{counts.map((n, i) => <i key={i} className={n ? "" : "z"} style={{ height: `${n ? Math.max(14, (n / max) * 100) : 6}%` }} title={`${fmtDate(days[i])}: ${n} touch${n === 1 ? "" : "es"}`} />)}</div>
          <div className="freq-x"><span>{fmtDate(days[0], { weekday: false })}</span><span>today</span></div>
          <div className="section-h" style={{ marginTop: 16 }}>Our side</div>
          <div className="stack" style={{ gap: 8 }}>{m.met.map((x) => <div key={x.rep} className="row"><Avatar who={x.rep} /><div className="grow"><b style={{ fontWeight: 500 }}>{firstName(x.rep)}</b>{x.rep === a.ownerId ? <span className="badge" style={{ marginLeft: 6 }}>owner</span> : null}<div className="muted small">{x.n} card{x.n === 1 ? "" : "s"} · first met {fmtDate(x.first)}</div></div></div>)}</div>
          {m.meetings.length ? <><div className="section-h" style={{ marginTop: 16 }}>Booked</div>{m.meetings.map((x) => <div key={x.at} className="row small"><Icon name="calendar" size={14} />{new Date(x.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })} IST<span className="muted">{/google-calendar/.test(x.detail) ? "· team calendar" : "· .ics file"}</span></div>)}</> : null}
        </div>
      </div>
      {m.caps.some((c) => c.note) ? <div><div className="section-h">What the reps wrote</div><div className="stack" style={{ gap: 8 }}>{m.caps.filter((c) => c.note).map((c) => <blockquote key={c.id} className="quote">{c.note}<footer>{firstName(c.capturedBy)} · {fmtDate(c.capturedAt)}</footer></blockquote>)}</div></div> : null}
    </>
  );
}

function OrgPerson({ p }: { p: Contact }) {
  return (
    <button className="ot-p" onClick={() => go({ page: "person", id: p.id })}>
      <span className="avatar lg" style={{ background: "var(--bg-muted)", color: "var(--fg-2)", border: "1px solid var(--border)" }}>{(p.name ?? "?").split(/\s+/).map((x) => x[0]).join("").slice(0, 2)}</span>
      <span className="grow" style={{ minWidth: 0 }}><b style={{ fontWeight: 500 }}>{p.name ?? "Unnamed"}</b>{p.nameNative ? <span className="indic muted"> {p.nameNative}</span> : null}<div className="muted small trunc">{p.title ?? "title not on card"}{p.optOut ? " · opted out" : ""}</div></span>
      <span className="knows" title={`Known by ${p.capturedBy.map(firstName).join(", ")}`}>{p.capturedBy.map((r) => <Avatar key={r} who={r} />)}</span>
    </button>
  );
}

export function PromiseList({ promises, showAll }: { promises: Commitment[]; showAll?: boolean }) {
  const { d, refresh } = useData();
  const toast = useToast();
  const [keeping, setKeeping] = useState<string | null>(null);
  const [ev, setEv] = useState("");
  if (!promises.length) return <div className="muted">Nothing promised to this buyer.</div>;
  const list = showAll ? promises : promises.filter((c) => c.status === "open");
  const keep = async (id: string) => {
    if (!ev.trim()) return;
    try { await api.action({ rep: "neha", kind: "keep", id, text: ev.trim() }); toast("Marked kept", "ok", () => void api.action({ rep: "neha", kind: "reopen", id }).then(refresh)); setKeeping(null); setEv(""); void refresh(); }
    catch (e) { toast(String((e as Error).message), "bad"); }
  };
  return (
    <div className="promise-list">
      {list.map((c) => {
        const s = d!.promiseStates[c.id]; const dl = dueLabel(c);
        return (
          <div key={c.id}>
            <div className={`pl ${s === "kept" ? "kept" : ""}`}>
              <button className="circ" disabled={c.status !== "open"} aria-label={`Mark "${c.what}" kept`} title="Mark kept (asks what was done)" onClick={() => { setKeeping(keeping === c.id ? null : c.id); setEv(""); }} />
              <span className="what"><span className="badge" style={{ marginRight: 6 }}>{KIND[c.kind] ?? c.kind}</span>{c.what}</span>
              <Who who={c.promisedBy} />
              <span className={`small ${s === "overdue" ? "late" : "muted"}`} style={{ minWidth: 92, textAlign: "right" }}>{s === "kept" || s === "waived" ? s : s === "snoozed" ? `snoozed to ${fmtDate(c.snoozedUntil)}` : `${dl.main} · ${dl.sub}`}</span>
              <span className="src">“{c.sourceSnippet}”{c.evidence ? <span style={{ fontStyle: "normal" }}> · {c.evidence}</span> : null}</span>
            </div>
            {keeping === c.id ? <div className="pl" style={{ gridTemplateColumns: "1fr auto auto", background: "var(--bg-subtle)" }}><input className="input" autoFocus placeholder="What was done? e.g. quote emailed 11 Dec" value={ev} onChange={(e) => setEv(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void keep(c.id); if (e.key === "Escape") setKeeping(null); }} /><button className="btn primary sm" disabled={!ev.trim()} onClick={() => void keep(c.id)}>Mark kept</button><button className="btn ghost sm" onClick={() => setKeeping(null)}>Cancel</button></div> : null}
          </div>
        );
      })}
    </div>
  );
}

function Messages({ msgs }: { msgs: Outbox[] }) {
  const { d } = useData();
  if (!msgs.length) return <Empty icon="mail" title="No messages yet">Drafts appear here the moment the agent writes one, with who must approve.</Empty>;
  const tone: Record<string, string> = { sent: "green", draft: "blue", blocked: "amber", rejected: "red", expired: "" };
  return <div className="stack">{msgs.map((o) => {
    const c = d!.book.contacts.find((x) => x.id === o.contactId);
    return (
      <div key={o.id} className="msg">
        <dl className="msg-h">
          <dt>To</dt><dd className="row">{c?.name ? `${c.name} · ` : ""}<span className="mono">{o.to}</span><span className={`badge ${tone[o.status] ?? ""}`} style={{ marginLeft: "auto" }}>{o.status}</span></dd>
          <dt>Via</dt><dd>{o.channel === "whatsapp" ? "WhatsApp" : "Email"} · drafted by {firstName(o.draftedFor)} {ago(o.createdAt)}{o.sentAt ? ` · sent ${ago(o.sentAt)}` : ""}</dd>
          {o.subject ? <><dt>Subject</dt><dd><b>{o.subject}</b></dd></> : null}
        </dl>
        <div className="msg-b">{o.body}</div>
        <div className="card-b stack" style={{ gap: 6, borderTop: "1px solid var(--divider)" }}>
          {o.blocks.length ? <div className="facts"><span className="label">Blocked by policy</span>{o.blocks.map((x) => <span key={x} className="fact why" style={{ color: "var(--amber-text)" }}>{x}</span>)}</div> : null}
          <div className="small muted">Approvers {o.approvers.map(firstName).join(" + ")} · {o.approvals.length ? `approved by ${o.approvals.map((x) => firstName(x.by)).join(", ")}` : "not approved"}{o.rejections?.length ? ` · rejected by ${firstName(o.rejections.at(-1)!.by)}: “${o.rejections.at(-1)!.reason}”` : ""}{o.edits?.length ? ` · edited ${o.edits.length}×` : ""}</div>
        </div>
      </div>
    );
  })}</div>;
}

const FREE = /@(gmail|yahoo|rediffmail|hotmail|outlook|icloud|proton)\./i;
/** One capture: the photo beside each field read from it, and how each one is known. */
export function CardEvidence({ cap }: { cap: Capture }) {
  const f = cap.fields;
  const v = (k: string) => f[k]?.value ?? null;
  const unsure = (k: string) => (f[k]?.confidence ?? 1) < 0.9 && f[k]?.status === "read";
  const phones = Object.keys(f).filter((k) => /^phone\d+$/.test(k));
  const emails = Object.keys(f).filter((k) => /^email\d+$/.test(k)).map((k) => v(k)).filter(Boolean) as string[];
  const row = (label: string, value: React.ReactNode, mark?: React.ReactNode) => <div className="attr" key={label + String(value)}><span>{label}</span><span>{value}{mark}</span></div>;
  return (
    <div className="cardshot">
      <div className="stack" style={{ gap: 6 }}>
        {cap.source === "photo" ? <img className="zoomable" onClick={() => zoom(api.photo(cap.id), `${firstName(cap.capturedBy)} · ${new Date(cap.capturedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST`)} src={api.photo(cap.id)} alt={`Card photographed by ${firstName(cap.capturedBy)}`} onError={(e) => { (e.target as HTMLImageElement).replaceWith(Object.assign(document.createElement("div"), { className: "noimg", textContent: "Recorded without a stored photo (demo seed)" })); }} /> : <div className="noimg">{cap.source === "voice" ? "Voice note, no card photo" : "Typed note, no card photo"}</div>}
        <div className="muted small row"><Avatar who={cap.capturedBy} />{firstName(cap.capturedBy)} · {new Date(cap.capturedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST{cap.channel ? ` · ${cap.channel}` : ""}</div>
      </div>
      <div className="attrs">
        {v("name") ? row("Name", <b style={{ fontWeight: 500 }}>{v("name")}</b>, unsure("name") ? <span className="prov warn">reads disagreed</span> : <span className="prov ok">✓ both reads</span>) : row("Name", <span className="faint">None printed: no person invented</span>)}
        {v("nameNative") ? row("Native", <span className="indic">{v("nameNative")}</span>) : null}
        {v("title") ? row("Title", v("title")) : null}
        {v("company") ? row("Company", v("company")) : null}
        {phones.map((k) => { const kind = v(`${k}_kind`); const fv = f[k]!; return fv.status === "partial" || !fv.value
          ? row("Phone", <span className="mask">{(fv.masked ?? "").replace(/X/gi, "•")}</span>, <span className="prov warn">hidden · never guessed</span>)
          : row(kind === "mobile" ? "Mobile" : kind === "landline" ? "Landline" : "Phone", <span className="mono">{fv.value}</span>, <span className="prov ok">✓ {kind === "mobile" ? "valid mobile" : kind === "landline" ? "valid STD code" : "valid"}</span>); })}
        {emails.map((e) => row("Email", <span className="mono">{e}</span>, FREE.test(e) ? <span className="prov info">free mail · not a company key</span> : <span className="prov ok">✓ company domain</span>))}
        {f.gstin?.status === "read" && v("gstin") ? row("GSTIN", <span className="mono">{v("gstin")}</span>, <span className="prov ok">✓ checksum</span>) : f.gstin?.status === "partial" ? row("GSTIN", <span className="mono">{f.gstin.masked}</span>, <span className="prov warn">failed checksum · not used</span>) : null}
        {v("website") ? row("Website", <span className="mono">{v("website")}</span>) : null}
        {v("city") ? row("City", v("city")) : null}
        {row("Note", cap.note ? <i>“{cap.note}”</i> : <span className="faint">No note</span>)}
      </div>
    </div>
  );
}
