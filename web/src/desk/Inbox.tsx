import { useEffect, useMemo, useRef, useState } from "react";
import { api, type OpenInteraction, type Overview } from "../api.ts";
import { Avatar, CoLogo, CountUp, Empty, FreeAnswer, Icon, Kbd, Md, Tier, Who, useKeys, useToast, type IconName } from "../ds.tsx";
import { CATEGORY, ago, dueLabel, firstName, fmtDate, fmtDateTime, inr, istToday, plusDays, relDays } from "../lib/format.ts";
import { askAgent, go, lookups, useData } from "./data.tsx";

/*
 * Inbox: only what a person must decide. Splits with counts (Superhuman keeps them under seven), the list
 * on the left, the item on the right with everything needed to decide, and single-key actions (Linear
 * triage): 1 yes · 2 no · 3 same person · H snooze · E edit · J/K move · [ ] split · Enter open · Z undo.
 */

export type Kind = "approval" | "question" | "conflict" | "slipped" | "review" | "duplicate" | "cold";
export interface Item { id: string; kind: Kind; title: string; sub: string; when?: string; late?: boolean; accountId?: string | null; ap?: OpenInteraction; payload?: unknown; rank: number; at?: string }
const KIND: Record<Kind, { label: string; icon: IconName; split: string }> = {
  approval: { label: "Approve", icon: "send", split: "Approvals" },
  question: { label: "Answer", icon: "chat", split: "Agent questions" },
  conflict: { label: "Settle", icon: "split", split: "Conflicts" },
  slipped: { label: "Slipped", icon: "clock", split: "Slipped promises" },
  review: { label: "Check", icon: "alert", split: "Needs review" },
  duplicate: { label: "Same?", icon: "merge", split: "Possible duplicates" },
  cold: { label: "Cold", icon: "snow", split: "Going cold" },
};
const ORDER: Kind[] = ["approval", "question", "conflict", "slipped", "review", "duplicate", "cold"];

export function inboxItems(d: Overview, approvals: OpenInteraction[]): Item[] {
  const b = d.book, { acct, accountOf } = lookups(d), today = istToday();
  const out: Item[] = [];
  for (const ap of approvals) {
    if (ap.tool === "ask_question" || ap.kind === "question") {
      const named = b.accounts.find((a) => a.name && ap.prompt.includes(a.name));
      out.push({ id: `aq:${ap.interactionId}`, kind: "question", rank: 1, title: ap.prompt.split(/(?<=[.?])\s/)[0]!.slice(0, 90), sub: "the agent is waiting for an answer before it continues", accountId: named?.id, ap });
      continue;
    }
    const input = (ap.input ?? {}) as { outboxId?: string; accountId?: string; start?: string; kind?: string };
    const o = input.outboxId ? b.outbox.find((x) => x.id === input.outboxId) : undefined;
    if (o && o.status !== "draft") continue;
    const a = acct.get(o?.accountId ?? input.accountId ?? "");
    const title = ap.tool === "send_followup" ? `${o?.channel === "whatsapp" ? "WhatsApp" : "Email"} to ${a?.name ?? o?.to ?? "a buyer"}`
      : ap.tool === "book_meeting" ? `Book a ${input.kind ?? "meeting"}: ${a?.name ?? "buyer"}` : ap.tool === "resolve_conflict" ? `Who leads ${a?.name ?? ""}?` : ap.prompt.split("\n")[0]!.slice(0, 80);
    const exp = o ? d.draftExpiry[o.id] : undefined;
    const hrs = exp ? (Date.parse(exp) - Date.now()) / 3_600_000 : null;
    out.push({ id: `ap:${ap.interactionId}`, kind: "approval", rank: 1, title, accountId: a?.id, ap, at: o?.createdAt,
      sub: o ? `${firstName(o.draftedFor)} drafted · needs ${o.approvers.map(firstName).join(" + ")}` : input.start ? fmtDateTime(input.start) + " IST" : "waiting for a decision",
      when: hrs !== null ? (hrs < 1 ? "expires soon" : `${Math.floor(hrs)}h left`) : undefined, late: hrs !== null && hrs < 12 });
  }
  for (const a of b.accounts.filter((x) => x.openConflict)) out.push({ id: `cf:${a.id}`, kind: "conflict", rank: 0, title: a.name ?? "Account", sub: `${[a.ownerId, ...a.coOwners].filter(Boolean).map((x) => firstName(x!)).join(" & ")} both promised things`, accountId: a.id });
  for (const c of b.commitments.filter((x) => d.promiseStates[x.id] === "overdue")) {
    const due = c.due ?? c.dueWindow?.to ?? today;
    out.push({ id: `sl:${c.id}`, kind: "slipped", rank: 2, title: c.what, sub: `${acct.get(c.accountId)?.name ?? ""} · ${firstName(c.promisedBy)}`, when: relDays(due, today), late: true, accountId: c.accountId, payload: c });
  }
  for (const c of b.contacts.filter((x) => x.maskedPhones.length && !x.mobiles.length && !x.doNotContact))
    out.push({ id: `qm:${c.id}`, kind: "review", rank: 3, title: `${c.name ?? "Contact"}: mobile partly hidden`, sub: `asked ${c.capturedBy.map(firstName).join(", ")} · never guessed`, accountId: c.accountId, payload: c });
  for (const a of b.accounts.filter((x) => x.category === "unknown"))
    out.push({ id: `qu:${a.id}`, kind: "review", rank: 3, title: `${a.name ?? a.companyDomain}: buyer, supplier or competitor?`, sub: a.website ? "website researched first" : `asked ${firstName(a.ownerId ?? "neha")}`, accountId: a.id, payload: a });
  const notDup = readNotDup();
  for (const [dupId, origId] of Object.entries(d.promiseDupes ?? {})) {
    if (notDup.includes(dupId)) continue;
    const dup = b.commitments.find((c) => c.id === dupId), orig = b.commitments.find((c) => c.id === origId);
    if (!dup || !orig) continue;
    out.push({ id: `pd:${dupId}`, kind: "review", rank: 3, title: orig.status === "done" ? "Promise already kept, recorded again?" : "Same promise recorded twice?", sub: `${acct.get(dup.accountId)?.name ?? ""} · ${firstName(orig.promisedBy)} and ${firstName(dup.promisedBy)}`, accountId: dup.accountId, payload: { dup, orig } });
  }
  for (const p of b.proposals.filter((x) => x.status === "open"))
    out.push({ id: `qp:${p.id}`, kind: "duplicate", rank: 3, title: `Same ${p.level}?`, sub: p.evidence.slice(0, 2).join("; "), payload: p, accountId: accountOf(p.targetId)?.id });
  for (const x of d.digest.goingCold) {
    const name = x.split(" (")[0]!; const a = b.accounts.find((y) => y.name === name);
    out.push({ id: `co:${name}`, kind: "cold", rank: 4, title: name, sub: x.slice(name.length).replace(/^\s*\(([^)]*)\):\s*/, "$1 · "), accountId: a?.id });
  }
  return out.sort((x, y) => x.rank - y.rank);
}

export default function Inbox({ items }: { items: Item[] }) {
  const { d } = useData();
  const [split, setSplit] = useState<"all" | Kind>(() => { try { return (sessionStorage.getItem("fd:split") as Kind) || "all"; } catch { return "all"; } });
  const [sel, setSel] = useState(0);
  const shown = split === "all" ? items : items.filter((i) => i.kind === split);
  const cur = shown[Math.min(sel, shown.length - 1)];
  const act = useRef<((k: string) => void) | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const live = useMemo(() => ["all", ...ORDER.filter((k) => items.some((i) => i.kind === k))] as ("all" | Kind)[], [items]);
  const pick = (s: "all" | Kind) => { setSplit(s); setSel(0); try { sessionStorage.setItem("fd:split", s); } catch { /* ignore */ } };
  useEffect(() => { if (sel > shown.length - 1) setSel(Math.max(0, shown.length - 1)); }, [shown.length, sel]);
  useEffect(() => { listRef.current?.querySelector(".ix-row.on")?.scrollIntoView({ block: "nearest" }); }, [sel, split]);
  useKeys({
    j: () => setSel((s) => Math.min(shown.length - 1, s + 1)), ArrowDown: () => setSel((s) => Math.min(shown.length - 1, s + 1)),
    k: () => setSel((s) => Math.max(0, s - 1)), ArrowUp: () => setSel((s) => Math.max(0, s - 1)),
    "]": () => pick(live[(live.indexOf(split) + 1) % live.length]!), "[": () => pick(live[(live.indexOf(split) + live.length - 1) % live.length]!),
    Enter: () => { if (cur?.accountId) go({ page: "company", id: cur.accountId }); },
    "1": () => act.current?.("1"), "2": () => act.current?.("2"), "3": () => act.current?.("3"), h: () => act.current?.("h"), e: () => act.current?.("e"),
  }, [shown, cur, split, live]);
  if (!d) return null;
  const r = d.report;

  return (
    <div className="page">
      <div className="page-h">
        <div><h1>Inbox</h1><p>{items.length ? `${items.length} thing${items.length === 1 ? "" : "s"} only a person can decide, most urgent first.` : "Nothing needs you right now."}</p></div>
      </div>
      <div className="metrics">
        <Metric label="Cards captured" v={r.captured.cards} h={`${r.captured.uniquePeople} people · ${r.captured.uniqueCompanies} companies`} />
        <Metric label="Worth chasing" v={(r.mix.byTier.HOT ?? 0) + (r.mix.byTier.WARM ?? 0)} h={`${r.mix.byTier.HOT ?? 0} hot · ${r.mix.byTier.WARM ?? 0} warm`} />
        <Metric label="Messaged within 5 days" v={`${r.speed.pct5d}%`} bad={r.speed.leads > 0 && r.speed.pct5d < r.speed.benchmark.pct5d} h={`exhibitor average ${r.speed.benchmark.pct5d}%`} meter={r.speed.pct5d} mark={r.speed.benchmark.pct5d} />
        <Metric label="Overdue promises" v={r.followUp.overdue} bad={r.followUp.overdue > 0} h={`${r.followUp.dueIn2Days} due in the next 2 days`} />
        <Metric label="Cost per good lead" v={inr(r.costs.perQualifiedLead)} h={`${inr(r.costs.perCard)} per card · ₹${(d.fair.stallInr / 1e5).toFixed(0)}L stall`} />
      </div>
      <div className="views" role="tablist" aria-label="Splits">
        {live.map((s) => <button key={s} role="tab" aria-selected={split === s} className={`view-tab ${split === s ? "on" : ""}`} onClick={() => pick(s)}>{s === "all" ? "All" : KIND[s].split}<span className="count">{s === "all" ? items.length : items.filter((i) => i.kind === s).length}</span></button>)}
      </div>
      <div className="inbox">
        <div style={{ display: "flex", flexDirection: "column", minHeight: 0, borderRight: "1px solid var(--border)" }}>
          <div className="ix-list" ref={listRef} role="listbox" aria-label="Items" style={{ borderRight: 0, flex: 1 }}>
            {shown.length === 0 ? <div className="ix-zero"><span className="big"><Icon name="check" size={20} /></span><b>All clear</b><span>Every buyer has one owner, nothing waits for approval, and no promise has slipped.</span></div>
              : shown.map((it, i) => (
                <button key={it.id} role="option" aria-selected={i === sel} className={`ix-row ${i === sel ? "on" : ""}`} onClick={() => setSel(i)}>
                  <span className={`ix-ic ${it.kind}`}><Icon name={KIND[it.kind].icon} size={13} /></span>
                  <span className="t trunc">{it.title}</span>
                  {it.when ? <span className={`w ${it.late ? "late" : ""}`}>{it.when}</span> : <span />}
                  <span className="s trunc">{it.sub}</span>
                </button>
              ))}
          </div>
          <div className="ix-keys"><span><Kbd>J</Kbd><Kbd>K</Kbd> move</span><span><Kbd>1</Kbd> yes</span><span><Kbd>2</Kbd> no</span><span><Kbd>H</Kbd> snooze</span><span><Kbd>↵</Kbd> open</span></div>
        </div>
        <div className="ix-detail">{cur ? <Detail key={cur.id} it={cur} register={(f) => { act.current = f; }} /> : <div className="ix-pane"><Empty title="Inbox zero">When a draft needs approval, a promise slips or two reps meet the same buyer, it shows up here.</Empty></div>}</div>
      </div>
    </div>
  );
}

export function Metric({ label, v, h, bad, meter, mark }: { label: string; v: string | number; h?: string; bad?: boolean; meter?: number; mark?: number }) {
  // Plain numbers and percentages count up into place; formatted values (₹, arrows) appear as they are.
  const pct = typeof v === "string" ? v.match(/^(\d+)%$/) : null;
  const shown = typeof v === "number" ? <CountUp value={v} /> : pct ? <><CountUp value={Number(pct[1])} />%</> : v;
  return <div className="metric"><span className="label">{label}</span><span className={`v ${bad ? "bad" : ""}`}>{shown}</span>{meter != null ? <div className="meter"><i className={bad ? "bad" : ""} style={{ width: `${Math.max(2, Math.min(100, meter))}%` }} />{mark != null ? <b style={{ left: `${mark}%` }} title={`benchmark ${mark}%`} /> : null}</div> : null}{h ? <span className="h">{h}</span> : null}</div>;
}

function Detail({ it, register }: { it: Item; register: (f: (k: string) => void) => void }) {
  const { d, refresh } = useData();
  const toast = useToast();
  const [mode, setMode] = useState<"view" | "keep" | "waive" | "snooze">("view");
  const [text, setText] = useState("");
  const apAct = useRef<((k: string) => void) | null>(null);
  const b = d!.book;
  const a = it.accountId ? b.accounts.find((x) => x.id === it.accountId) : undefined;
  const today = istToday();

  const promise = async (kind: "keep" | "waive" | "snooze", id: string, extra: { text?: string; until?: string }, label: string) => {
    try {
      await api.action({ rep: "neha", kind, id, ...extra });
      toast(label, "ok", () => void api.action({ rep: "neha", kind: "reopen", id }).then(refresh));
      setMode("view"); setText(""); void refresh();
    } catch (e) { toast(String((e as Error).message), "bad"); }
  };
  useEffect(() => register((k) => {
    if (it.kind === "approval") return apAct.current?.(k);
    if (it.kind === "review" && it.id.startsWith("pd:")) { const btns = document.querySelectorAll<HTMLButtonElement>(".ix-pane .actions .btn"); if (k === "1") btns[0]?.click(); if (k === "2") btns[1]?.click(); return; }
    if (it.kind === "slipped") { if (k === "1") setMode("keep"); if (k === "2") setMode("waive"); if (k === "h") setMode("snooze"); }
    if (it.kind === "duplicate") { const p = it.payload as Overview["book"]["proposals"][number]; if (k === "3" || k === "1") askAgent({ rep: "neha", text: `Merge proposal ${p.id}: they are the same ${p.level}. Merge them.`, send: true }); if (k === "2") askAgent({ rep: "neha", text: `Merge proposal ${p.id}: different ${p.level}s. Keep them apart.`, send: true }); }
  }));

  const Header = ({ children }: { children?: React.ReactNode }) => (
    <div className="row" style={{ alignItems: "flex-start" }}>
      {a ? <CoLogo name={a.name} size="lg" /> : null}
      <div className="grow"><h2>{it.title}</h2><div className="ix-meta">{a ? <><a href={`#/companies/${a.id}`}>{a.name}</a><Tier tier={a.tier} /><span>{CATEGORY[a.category]}</span>{a.ownerId ? <Who who={a.ownerId} sub="owner" /> : null}</> : null}{children}</div></div>
    </div>
  );

  if (it.kind === "question" && it.ap) return <div className="ix-pane"><Question ap={it.ap} accountId={it.accountId ?? undefined} /></div>;
  if (it.kind === "approval" && it.ap) return <div className="ix-pane"><Approval ap={it.ap} register={(f) => { apAct.current = f; }} /></div>;

  if (it.kind === "conflict" && a) return <div className="ix-pane"><Settle a={a} /></div>;

  if (it.kind === "slipped") {
    const c = it.payload as Overview["book"]["commitments"][number];
    const due = c.due ?? c.dueWindow?.to ?? null;
    return (
      <div className="ix-pane">
        <Header><span className="late">due {fmtDate(due)} · {due ? relDays(due, today) : ""}</span></Header>
        <dl className="kv">
          <dt>Promised by</dt><dd><Who who={c.promisedBy} /></dd>
          <dt>From the note</dt><dd><i>“{c.sourceSnippet}”</i><div className="muted small">{c.dueRule}</div></dd>
          {c.remindedAt?.length ? <><dt>Reminders</dt><dd>{c.remindedAt.length} sent on Telegram</dd></> : null}
        </dl>
        {mode === "keep" ? <Sub label="What was done? This is the evidence on record." ph="e.g. quote emailed 11 Dec" text={text} setText={setText} cta="Mark kept" go={() => promise("keep", c.id, { text }, `Kept: ${c.what}`)} cancel={() => setMode("view")} />
          : mode === "waive" ? <Sub label="Why is it no longer needed?" ph="e.g. buyer said no sample needed" chips={["Buyer said not needed", "Replaced by a visit", "Buyer chose another supplier"]} text={text} setText={setText} cta="Waive promise" danger go={() => promise("waive", c.id, { text }, `Waived: ${c.what}`)} cancel={() => setMode("view")} />
          : mode === "snooze" ? (
            <div className="subform"><span className="label">Snooze until… It comes back sooner if the buyer replies.</span>
              <div className="row wrap">{([["Tomorrow", 1], ["In 3 days", 3], ["In a week", 7]] as const).map(([l, n]) => <button key={l} className="chip" onClick={() => promise("snooze", c.id, { until: plusDays(today, n) }, `Snoozed to ${fmtDate(plusDays(today, n))}`)}>{l} <span className="muted">{fmtDate(plusDays(today, n))}</span></button>)}<button className="btn ghost sm" onClick={() => setMode("view")}>Cancel</button></div>
            </div>
          ) : (
            <>
              <div className="muted">A promise that slips quietly costs more than one moved openly. Tell the buyer a new date before they chase us, or close it with what was done.</div>
              <div className="actions">
                <button className="btn primary" onClick={() => askAgent({ rep: a?.ownerId ?? c.promisedBy, text: `${a?.name}: "${c.what}" (promised by ${firstName(c.promisedBy)}) was due ${fmtDate(due)}. Draft a short note to the buyer with a new date.`, send: true, context: a?.name ?? undefined })}><Icon name="sparkle" size={14} />Draft new-date note</button>
                <button className="btn" onClick={() => setMode("keep")}>Done already <Kbd>1</Kbd></button>
                <button className="btn" onClick={() => setMode("waive")}>Not needed <Kbd>2</Kbd></button>
                <button className="btn" onClick={() => setMode("snooze")}>Snooze <Kbd>H</Kbd></button>
              </div>
            </>
          )}
      </div>
    );
  }

  if (it.kind === "duplicate") return <div className="ix-pane"><SamePerson p={it.payload as Overview["book"]["proposals"][number]} /></div>;

  if (it.kind === "review" && it.id.startsWith("pd:")) {
    const { dup, orig } = it.payload as { dup: Overview["book"]["commitments"][number]; orig: Overview["book"]["commitments"][number] };
    const same = async () => { try { await api.action({ rep: "neha", kind: "waive", id: dup.id, text: `duplicate of ${orig.id} (${orig.what})` }); toast("Folded into one promise", "ok", () => void api.action({ rep: "neha", kind: "reopen", id: dup.id }).then(refresh)); void refresh(); } catch (e) { toast(String((e as Error).message), "bad"); } };
    return (
      <div className="ix-pane">
        <Header />
        <div className="muted">Same buyer, same kind of promise, due within 3 days, so it is probably one promise written twice (here in two languages, or by two reps). Code flagged it; you decide.</div>
        <div className="vs">{[orig, dup].map((c, i) => (
          <div key={c.id}><div className="row"><Who who={c.promisedBy} /><span className={`badge ${c.status === "done" ? "green" : ""}`} style={{ marginLeft: "auto" }}>{c.status === "done" ? "already kept" : i === 0 ? "recorded first" : "recorded later"}</span></div>
            <b style={{ fontWeight: 500 }}>{c.what}</b><div className="muted small">{dueLabel(c, today).main} · <i>“{c.sourceSnippet}”</i></div></div>))}
        </div>
        <div className="actions">
          <button className="btn primary" onClick={() => void same()}><Icon name="merge" size={14} />{orig.status === "done" ? "Same promise: already kept, close this copy" : "Same promise: keep the first"}<Kbd>1</Kbd></button>
          <button className="btn" onClick={() => { writeNotDup([...readNotDup(), dup.id]); toast("Kept as two promises"); void refresh(); }}>Two different promises<Kbd>2</Kbd></button>
        </div>
      </div>
    );
  }

  if (it.kind === "review") {
    const p = it.payload as Record<string, unknown>;
    if ("maskedPhones" in p) return (
      <div className="ix-pane">
        <Header />
        <div className="muted">A thumb covered part of the number. The agent stored only the digits it could see and asked the rep. A number typed later must match every visible digit and must be one the rep actually typed.</div>
        <div className="mask big">{(p.maskedPhones as string[])[0]!.replace(/X/gi, "•")}</div>
        {(p.emails as string[]).length ? <div className="muted">Meanwhile the card's email works: <span className="mono">{(p.emails as string[])[0]}</span></div> : null}
        <div className="actions"><button className="btn" onClick={() => askAgent({ rep: (p.capturedBy as string[])[0] ?? "neha", text: `${p.name as string}'s full mobile is `, context: `The card photo hid part of ${p.name as string}'s number` })}>Enter it as {firstName((p.capturedBy as string[])[0] ?? "neha")}</button></div>
      </div>
    );
    return (
      <div className="ix-pane">
        <Header />
        <div className="muted">The card doesn't show whether they'd buy from us, sell to us, or compete. {a?.website ? "The research subagent reads their website first and cites what it found; the rep is asked only if that's inconclusive." : "The rep has been asked."}</div>
        {a?.categoryEvidence.length ? <div className="muted small">Evidence so far: {a.categoryEvidence.join("; ")}</div> : null}
        {a ? <div className="actions">{["buyer", "supplier", "competitor"].map((cat) => <button key={cat} className="btn" onClick={() => askAgent({ rep: "neha", text: `${a.name} is a ${cat}. Record that (category ${cat}).`, send: true })}>It's a {cat}</button>)}<button className="btn ghost" onClick={() => askAgent({ rep: "neha", text: `Research ${a.name}${a.website ? ` (${a.website})` : ""} and tell me if they're a buyer, supplier or competitor.`, send: true })}><Icon name="globe" size={14} />Research it</button></div> : null}
      </div>
    );
  }

  return (
    <div className="ix-pane">
      <Header />
      <div className="muted">Met at the fair, no message yet. {it.sub}</div>
      {a ? <div className="actions"><button className="btn primary" onClick={() => askAgent({ rep: a.ownerId ?? "neha", text: `Draft the first follow-up to ${a.name}.`, send: true, context: a.name ?? undefined })}><Icon name="sparkle" size={14} />Draft as {firstName(a.ownerId ?? "neha")}</button><button className="btn" onClick={() => go({ page: "company", id: a.id })}>Open company</button></div> : null}
    </div>
  );
}

function Sub({ label, ph, chips, text, setText, cta, go: run, cancel, danger }: { label: string; ph: string; chips?: string[]; text: string; setText: (s: string) => void; cta: string; go: () => void; cancel: () => void; danger?: boolean }) {
  return (
    <div className="subform">
      <span className="label">{label}</span>
      {chips ? <div className="row wrap">{chips.map((c) => <button key={c} className={`chip ${text === c ? "on" : ""}`} onClick={() => setText(c)}>{c}</button>)}</div> : null}
      <input className="input" autoFocus value={text} placeholder={ph} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && text.trim()) run(); if (e.key === "Escape") cancel(); }} />
      <div className="actions"><button className={`btn ${danger ? "danger solid" : "primary"}`} disabled={!text.trim()} onClick={run}>{cta}</button><button className="btn ghost" onClick={cancel}>Cancel</button></div>
    </div>
  );
}

/* ------------------------------------------------------------------ approval (Salesforce review-before-send) */
export function Approval({ ap, register }: { ap: OpenInteraction; register?: (f: (k: string) => void) => void }) {
  const { d, refresh } = useData();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"view" | "edit" | "reject">("view");
  const [sent, setSent] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [reason, setReason] = useState("");
  const b = d!.book;
  const input = (ap.input ?? {}) as { outboxId?: string; accountId?: string; leadRep?: string; ccReps?: string[]; note?: string; kind?: string; start?: string; durationMin?: number | null; inviteBuyer?: boolean; agenda?: string | null };
  const o = input.outboxId ? b.outbox.find((x) => x.id === input.outboxId) : undefined;
  const a = b.accounts.find((x) => x.id === (o?.accountId ?? input.accountId));
  const contact = o ? b.contacts.find((c) => c.id === o.contactId) : undefined;
  const missing = o ? o.approvers.filter((x) => !o.approvals.some((y) => y.by === x)) : ["neha"];
  // On the desk you approve as yourself (Neha). For a draft only its owner can approve, the demo lets you sign in as them.
  const as = ap.tool === "send_followup" ? (missing.includes("neha") ? "neha" : missing[0] ?? "neha") : "neha";
  const exp = o ? d!.draftExpiry[o.id] : undefined;
  const keeps = (o?.fulfils ?? []).map((id) => b.commitments.find((c) => c.id === id)).filter(Boolean);

  const respond = async (optionId: "approve" | "deny") => {
    if (busy) return;
    if (optionId === "deny" && o) { setMode("reject"); return; }
    setBusy(true);
    try {
      const r = await api.respond({ rep: as, sessionId: ap.sessionId, interactionId: ap.interactionId, optionId });
      if (!r.error && optionId === "approve" && ap.tool === "send_followup" && missing.length <= 1) setSent(`${o?.channel === "whatsapp" ? "WhatsApp" : "Email"} to ${o?.to ?? a?.name}`);
      toast(r.error ? r.error : optionId === "deny" ? "Declined" : ap.tool === "book_meeting" ? `Booked: ${a?.name ?? "meeting"}` : ap.tool === "resolve_conflict" ? `Settled: ${a?.name ?? ""}` : missing.length > 1 ? `Approved as ${firstName(as)}: waiting for ${missing.filter((x) => x !== as).map(firstName).join(" + ")}` : `Sent to ${a?.name ?? o?.to}`, r.error ? "bad" : "ok");
      void refresh();
    } catch (e) { toast(String((e as Error).message), "bad"); } finally { setBusy(false); }
  };
  const reject = async () => {
    if (!o) return;
    setBusy(true);
    try { await api.action({ rep: "neha", kind: "reject", id: o.id, text: reason.trim() || "rejected on the desk", sessionId: ap.sessionId, interactionId: ap.interactionId }); toast(`Rejected: nothing goes to ${a?.name ?? "the buyer"}`); void refresh(); }
    catch (e) { toast(String((e as Error).message), "bad"); } finally { setBusy(false); }
  };
  const saveEdit = async () => {
    if (!o) return;
    setBusy(true);
    try { await api.action({ rep: "neha", kind: "edit", id: o.id, text: body }); toast("Saved. Approvals start again on the new text"); setMode("view"); void refresh(); }
    catch (e) { toast(String((e as Error).message), "bad"); } finally { setBusy(false); }
  };
  useEffect(() => register?.((k) => { if (k === "1") void respond("approve"); if (k === "2") void respond("deny"); if (k === "e" && o) { setBody(o.body); setMode("edit"); } }));

  if (sent) return (
    <div className="sent-stamp">
      <span className="stamp"><Icon name="check" size={26} /></span>
      <h2>Sent</h2>
      <div className="muted">{sent} · approved by {firstName(as)} · logged in the audit trail</div>
      <div className="muted small">The lead moves to Attempting; promises this message keeps are closed with it as evidence.</div>
    </div>
  );
  const title = ap.tool === "book_meeting" ? `Book a ${input.kind ?? "meeting"} with ${a?.name ?? "the buyer"}` : ap.tool === "resolve_conflict" ? `${firstName(input.leadRep ?? "")} leads ${a?.name ?? ""}` : `${o?.channel === "whatsapp" ? "WhatsApp" : "Email"} to ${a?.name ?? o?.to ?? "buyer"}`;
  return (
    <>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <CoLogo name={a?.name} size="lg" />
        <div className="grow">
          <h2>{title}</h2>
          <div className="ix-meta">{a ? <><a href={`#/companies/${a.id}`}>{a.name}</a><Tier tier={a.tier} /></> : null}{o ? <span>drafted by {firstName(o.draftedFor)} {ago(o.createdAt)}</span> : null}{exp ? <span className={(Date.parse(exp) - Date.now()) / 3.6e6 < 12 ? "late" : ""} title="Unapproved drafts are cancelled after 72 hours, never sent"><Icon name="clock" size={12} /> cancels {fmtDateTime(exp)}</span> : null}</div>
        </div>
      </div>
      {o ? <div className="steps-h" aria-label="Approvals">{o.approvers.map((x) => { const got = o.approvals.find((y) => y.by === x); return <span key={x} className={`step-ap ${got ? "done" : x === as ? "you" : ""}`}><Avatar who={x} />{firstName(x)} {got ? `approved ${ago(got.at)}` : x === as ? "· you" : "· waiting"}</span>; })}</div> : null}

      {ap.tool === "book_meeting" && input.start ? (
        <div className="msg"><dl className="msg-h"><dt>When</dt><dd><b>{fmtDateTime(input.start)} IST</b>{a?.isEu ? <span className="muted"> · {new Date(input.start).toLocaleString("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", minute: "2-digit" })} Lisbon</span> : null}</dd><dt>Length</dt><dd>{input.durationMin ?? (input.kind === "visit" ? 120 : 30)} min</dd><dt>Invite</dt><dd>{input.inviteBuyer ? "buyer gets a calendar invite" : "our calendar only"}</dd></dl>{input.agenda ? <div className="msg-b">{input.agenda}</div> : null}</div>
      ) : o ? (
        <div className="msg">
          <dl className="msg-h"><dt>To</dt><dd>{contact?.name ? `${contact.name} · ` : ""}<span className="mono">{o.to}</span></dd><dt>Via</dt><dd>{o.channel === "whatsapp" ? "WhatsApp, from the rep's phone" : "Email"}</dd>{o.subject ? <><dt>Subject</dt><dd><b>{o.subject}</b></dd></> : null}</dl>
          <div className="msg-b">{mode === "edit" ? <textarea value={body} onChange={(e) => setBody(e.target.value)} autoFocus aria-label="Message text" /> : o.body}</div>
        </div>
      ) : <div className="msg"><div className="msg-b">{input.note ?? ap.prompt}</div></div>}

      {o ? <ul className="checks inline">{[
        { ok: o.groundedFacts.length > 0, t: o.groundedFacts.length ? `Every claim traced to the card or notes (${o.groundedFacts.length} fact${o.groundedFacts.length === 1 ? "" : "s"})` : "Cites no booth fact" },
        { ok: !o.blocks.length, t: o.blocks.length ? o.blocks[0]! : "Passes the send policy: no price, no unapproved claims, cooldown respected" },
        { ok: !!contact && !contact.doNotContact, t: contact?.doNotContact ? "Contact opted out" : o.channel === "whatsapp" ? "WhatsApp opt-in on record" : "Verified email address" },
      ].map((c, i) => <li key={i} className={c.ok ? "ok" : "no"} style={{ ["--i" as string]: i } as React.CSSProperties}><span>{c.ok ? "✓" : "✕"}</span>{c.t}</li>)}</ul> : null}
      {o?.groundedFacts.length ? <div className="facts"><span className="label">Built on</span>{o.groundedFacts.map((f) => <span key={f} className="fact"><Icon name="check" size={12} />{f}</span>)}</div> : null}
      {keeps.length ? <div className="facts"><span className="label">Keeps</span>{keeps.map((c) => <span key={c!.id} className="fact keeps"><Icon name="checkCircle" size={12} />{c!.what}</span>)}</div> : null}
      {o?.approvalReasons?.length ? <div className="facts"><span className="label">Why these approvers</span>{o.approvalReasons.map((x) => <span key={x} className="fact why">{x}</span>)}</div> : null}
      {o?.edits?.length ? <details><summary className="muted small">Edited {o.edits.length}× · last by {firstName(o.edits.at(-1)!.by)} {ago(o.edits.at(-1)!.at)}</summary><div className="diff" style={{ marginTop: 8 }}><del>{o.edits.at(-1)!.before}</del><ins>{o.edits.at(-1)!.after}</ins></div></details> : null}

      {mode === "reject" ? (
        <Sub label="Why not? The drafter sees this, and it stays in the audit log." ph="Or type a reason" chips={["Too pushy for a first message", "Wrong person", "Wait for their reply", "Facts need checking"]} text={reason} setText={setReason} cta="Reject draft" danger go={() => void reject()} cancel={() => setMode("view")} />
      ) : mode === "edit" ? (
        <div className="actions"><button className="btn primary" disabled={busy || !body.trim()} onClick={() => void saveEdit()}>Save edit</button><button className="btn ghost" onClick={() => setMode("view")}>Cancel</button><span className="muted small">Saving keeps the old text in the log and asks every approver again.</span></div>
      ) : (
        <div className="actions">
          <button className="btn primary" disabled={busy} onClick={() => void respond("approve")}>{busy ? "Working…" : ap.tool === "book_meeting" ? (input.inviteBuyer ? "Book and invite" : "Book it") : ap.tool === "resolve_conflict" ? "Approve" : missing.length > 1 ? `Approve as ${firstName(as)}` : as === "neha" ? "Approve and send" : `Approve as ${firstName(as)} and send`}<Kbd>1</Kbd></button>
          {o ? <button className="btn" disabled={busy} onClick={() => { setBody(o.body); setMode("edit"); }}><Icon name="edit" size={14} />Edit<Kbd>E</Kbd></button> : null}
          <button className="btn danger" disabled={busy} onClick={() => void respond("deny")}>{o ? "Reject…" : "Decline"}<Kbd>2</Kbd></button>
          {as !== "neha" ? <span className="muted small">Only {firstName(as)} (the owner) can approve this. Demo: you are signing in as them.</span> : null}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ duplicate review (HubSpot) */
function SamePerson({ p }: { p: Overview["book"]["proposals"][number] }) {
  const { d } = useData();
  const b = d!.book;
  const side = (id: string) => {
    const c = b.contacts.find((x) => x.id === id);
    const a = b.accounts.find((x) => x.id === (c?.accountId ?? id));
    const cap = c ? b.captures.find((x) => x.id === c.captureIds[0]) : b.captures.find((x) => x.accountId === a?.id);
    return { Name: c?.name, Title: c?.title, Company: a?.name, Mobile: c?.mobiles[0] ?? c?.maskedPhones[0], Email: c?.emails[0], City: c?.city ?? a?.city, "Met by": c?.capturedBy.map(firstName).join(", ") ?? (a?.ownerId ? firstName(a.ownerId) : undefined), "Card from": cap ? fmtDate(cap.capturedAt) : undefined };
  };
  const L = side(p.incomingId), R = side(p.targetId);
  const norm = (v: unknown) => String(v ?? "").toLowerCase().replace(/[^a-z0-9@]/g, "");
  return (
    <>
      <div><h2>Same {p.level}?</h2><div className="ix-meta"><span>match score {p.score.toFixed(2)}</span><span>auto-merge only happens on a hard key (same mobile or personal email)</span></div></div>
      <table className="cmp"><thead><tr><th /><th>New card</th><th>Already in the book</th></tr></thead>
        <tbody>{(Object.keys(L) as (keyof typeof L)[]).map((k) => { const same = L[k] && R[k] && norm(L[k]) === norm(R[k]); const diff = L[k] && R[k] && !same; return <tr key={k} className={same ? "same" : diff ? "diff" : ""}><th>{k}</th><td>{L[k] ?? "—"}</td><td>{R[k] ?? "—"}</td></tr>; })}</tbody></table>
      <div className="facts"><span className="label">For</span>{p.evidence.map((x) => <span key={x} className="fact">{x}</span>)}</div>
      {p.against.length ? <div className="facts"><span className="label">Against</span>{p.against.map((x) => <span key={x} className="fact why">{x}</span>)}</div> : null}
      <div className="muted small">Both cards stay in the person's card history either way. Nothing is deleted.</div>
      <div className="actions">
        <button className="btn primary" onClick={() => askAgent({ rep: "neha", text: `Merge proposal ${p.id}: they are the same ${p.level}. Merge them.`, send: true })}><Icon name="merge" size={14} />Same {p.level}, merge<Kbd>3</Kbd></button>
        <button className="btn" onClick={() => askAgent({ rep: "neha", text: `Merge proposal ${p.id}: different ${p.level}s. Keep them apart.`, send: true })}>Different, keep apart<Kbd>2</Kbd></button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ a question the agent asked (it waits for the answer) */
function Question({ ap, accountId }: { ap: OpenInteraction; accountId?: string }) {
  const { d, refresh } = useData();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const a = accountId ? d!.book.accounts.find((x) => x.id === accountId) : undefined;
  const send = async (x: { optionId?: string; text?: string }) => {
    setBusy(true);
    try { const r = await api.respond({ rep: a?.ownerId ?? "neha", sessionId: ap.sessionId, interactionId: ap.interactionId, ...x }); setReply(r.reply ?? r.error ?? "Done."); toast("Answered: the agent carried on"); void refresh(); }
    catch (e) { toast(String((e as Error).message), "bad"); } finally { setBusy(false); }
  };
  return (
    <>
      <div className="row" style={{ alignItems: "flex-start" }}>{a ? <CoLogo name={a.name} size="lg" /> : <span className="ix-ic question" style={{ width: 40, height: 40 }}><Icon name="chat" /></span>}
        <div className="grow"><h2>The agent asks</h2><div className="ix-meta">{a ? <><a href={`#/companies/${a.id}`}>{a.name}</a>{a.ownerId ? <Who who={a.ownerId} sub="owner" /> : null}</> : null}<span>it will continue as soon as someone answers</span></div></div></div>
      <div className="msg"><div className="msg-b">{ap.prompt}</div></div>
      {reply ? <div className="summary"><p><Md text={reply} /></p></div> : ap.options.length
        ? <div className="actions">{ap.options.map((o) => <button key={o.id} className="btn" disabled={busy} onClick={() => void send({ optionId: o.id })}>{o.label}</button>)}</div>
        : <FreeAnswer disabled={busy} onAnswer={(t) => void send({ text: t })} />}
    </>
  );
}

/* ------------------------------------------------------------------ settle a conflict: two voices become one */
function Settle({ a }: { a: Overview["book"]["accounts"][number] }) {
  const { d } = useData();
  const b = d!.book, today = istToday();
  const cs = b.commitments.filter((c) => c.accountId === a.id && c.status === "open");
  const reps = [...new Set([a.ownerId!, ...a.coOwners])].filter(Boolean);
  const weight = (rep: string) => cs.filter((c) => c.promisedBy === rep).reduce((s, c) => s + (c.due ? 2 : 1) + (c.kind === "sample" || c.kind === "quote" ? 1 : 0), 0);
  const suggested = [...reps].sort((x, y) => weight(y) - weight(x))[0]!;
  const [lead, setLead] = useState(suggested);
  const cc = reps.filter((x) => x !== lead);
  const met = (rep: string) => b.captures.filter((c) => c.accountId === a.id && c.capturedBy === rep).map((c) => c.capturedAt).sort()[0];
  // The buyer hears every promise once, from one person: merged, same-kind duplicates folded, earliest first.
  const dupes = d!.promiseDupes ?? {};
  const merged = cs.slice().sort((x, y) => (x.due ?? x.dueWindow?.to ?? "9").localeCompare(y.due ?? y.dueWindow?.to ?? "9"))
    .filter((c) => !(dupes[c.id] && cs.some((o) => o.id === dupes[c.id])))
    .filter((c, i, arr) => arr.findIndex((y) => y.kind === c.kind && y.what.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12) === c.what.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12)) === i);
  return (
    <>
      <div className="row" style={{ alignItems: "flex-start" }}><CoLogo name={a.name} size="lg" /><div className="grow"><h2>Who leads {a.name}?</h2><div className="ix-meta"><span>{reps.length} reps met this buyer and promised different things</span><span className="late">every message is on hold</span></div></div></div>
      <div className="leads">{reps.map((rep) => (
        <button key={rep} className={`lead-card ${lead === rep ? "on" : ""}`} onClick={() => setLead(rep)} aria-pressed={lead === rep}>
          <div className="row"><Avatar who={rep} size="lg" /><div className="grow"><b>{firstName(rep)}</b><div className="muted small">met {met(rep) ? fmtDate(met(rep)!) : "them"}{rep === suggested ? " · suggested" : ""}</div></div><span className="radio" aria-hidden /></div>
          <ul>{cs.filter((c) => c.promisedBy === rep).map((c) => <li key={c.id}>{c.what}<span className="muted"> · {dueLabel(c, today).main}</span></li>)}{cs.filter((c) => c.promisedBy === rep).length === 0 ? <li className="muted">nothing promised</li> : null}</ul>
        </button>
      ))}</div>
      <div className="merge-arrow" aria-hidden><Icon name="merge" size={16} /> becomes one message</div>
      <div className="one-voice" key={lead}>
        <div className="ov-h"><Avatar who={lead} /><b>From {firstName(lead)}</b>{cc.length ? <span className="muted small">cc {cc.map(firstName).join(", ")}</span> : null}<span className="badge accent" style={{ marginLeft: "auto" }}>one voice</span></div>
        <ul className="ov-list">{merged.map((c, i) => <li key={c.id} style={{ ["--i" as string]: i } as React.CSSProperties}><Icon name="checkCircle" size={13} /><span className="grow">{c.what}</span><span className="muted small">{dueLabel(c, today).main}</span>{c.promisedBy !== lead ? <span className="badge">from {firstName(c.promisedBy)}</span> : null}</li>)}</ul>
        <div className="muted small">{cs.length - merged.length > 0 ? `${cs.length - merged.length} duplicate promise(s) folded in. ` : ""}Neha approves the split; then the agent drafts this as one message from {firstName(lead)}.</div>
      </div>
      <div className="actions"><button className="btn primary" onClick={() => askAgent({ rep: "neha", text: `Settle ${a.name}: ${firstName(lead)} leads${cc.length ? `, cc ${cc.map(firstName).join(" and ")}` : ""}. One combined message covering every promise.`, send: true, context: a.name ?? undefined })}><Icon name="split" size={14} />Settle: {firstName(lead)} leads</button><span className="muted small">You'll approve the split in the agent panel.</span></div>
    </>
  );
}

function readNotDup(): string[] { try { return JSON.parse(localStorage.getItem("fd:notdup") ?? "[]") as string[]; } catch { return []; } }
function writeNotDup(v: string[]) { try { localStorage.setItem("fd:notdup", JSON.stringify(v)); } catch { /* ignore */ } }
