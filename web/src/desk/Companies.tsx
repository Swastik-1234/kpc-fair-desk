import { useMemo, useState } from "react";
import { CardThumb, CoLogo, Empty, Icon, Kbd, Stage, Tier, Who, useKeys } from "../ds.tsx";
import { CATEGORY, ago, downloadCsv, dueLabel, firstName, inr, istToday } from "../lib/format.ts";
import { askAgent, go, useData, type Account } from "./data.tsx";

/*
 * Companies: every company met, as one records table (Attio), with saved views across the top
 * (Linear / Folk), quick filters, sortable columns, a board grouped by stage, row selection with a
 * bulk bar, and CSV export. Lead stages move by themselves on real events.
 */

type ViewId = "leads" | "hot" | "untouched" | "waiting" | "booked" | "export" | "suppliers" | "competitors" | "all";
const VIEWS: { id: ViewId; label: string; hint: string }[] = [
  { id: "leads", label: "Leads", hint: "buyers worth chasing, ranked" },
  { id: "hot", label: "Hot", hint: "the top tier" },
  { id: "untouched", label: "Untouched 48h+", hint: "met over two days ago, no message yet" },
  { id: "waiting", label: "Waiting on buyer", hint: "messaged, no reply" },
  { id: "booked", label: "Meeting booked", hint: "a call or visit is on the calendar" },
  { id: "export", label: "Export", hint: "overseas buyers" },
  { id: "suppliers", label: "Suppliers", hint: "they want to sell to us: for purchase" },
  { id: "competitors", label: "Competitors", hint: "never quoted a price" },
  { id: "all", label: "All companies", hint: "everyone met at the fair" },
];
type SortKey = "rank" | "name" | "value" | "next" | "last";
const BOARD: { id: string; label: string; color: string }[] = [
  { id: "settle", label: "Settle first", color: "var(--red)" }, { id: "new", label: "New", color: "var(--fg-faint)" },
  { id: "attempting", label: "Attempting", color: "var(--amber)" }, { id: "connected", label: "Connected", color: "var(--blue-text)" },
  { id: "qualified", label: "Meeting booked", color: "var(--green)" },
];

export default function Companies() {
  const { d } = useData();
  const [view, setView] = useState<ViewId>(() => { try { return (localStorage.getItem("fd:view") as ViewId) || "leads"; } catch { return "leads"; } });
  const [layout, setLayout] = useState<"table" | "board">(() => { try { return (localStorage.getItem("fd:layout") as "table" | "board") || "table"; } catch { return "table"; } });
  const [owner, setOwner] = useState("all");
  const [tier, setTier] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "rank", dir: 1 });
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const pickView = (v: ViewId) => { setView(v); setPicked(new Set()); try { localStorage.setItem("fd:view", v); } catch { /* ignore */ } };
  const pickLayout = (l: "table" | "board") => { setLayout(l); try { localStorage.setItem("fd:layout", l); } catch { /* ignore */ } };
  useKeys({ b: () => pickLayout(layout === "table" ? "board" : "table") }, [layout]);

  const model = useMemo(() => {
    if (!d) return null;
    const b = d.book, today = istToday();
    const rank = new Map(d.top.map((t) => [t.accountId, t.rank]));
    const rows = b.accounts.map((a) => {
      const people = b.contacts.filter((c) => c.accountId === a.id);
      const caps = b.captures.filter((c) => c.accountId === a.id);
      const open = b.commitments.filter((c) => c.accountId === a.id && c.status === "open" && d.promiseStates[c.id] !== "snoozed");
      const next = open.slice().sort((x, y) => (x.due ?? x.dueWindow?.to ?? "9").localeCompare(y.due ?? y.dueWindow?.to ?? "9"))[0];
      const first = caps.map((c) => c.capturedAt).sort()[0] ?? null;
      const st = a.openConflict ? "settle" : d.stages[a.id]?.stage ?? "new";
      const lastTouch = [a.lastSentAt, a.lastReplyAt].filter(Boolean).sort().at(-1) ?? null;
      return { a, people, caps, next, first, st, because: d.stages[a.id]?.because ?? "", rank: rank.get(a.id) ?? 999, lastTouch, met: [...new Set(caps.map((c) => c.capturedBy))], overdue: open.some((c) => d.promiseStates[c.id] === "overdue") };
    });
    const isLead = (a: Account) => ["buyer", "export_buyer", "unknown"].includes(a.category) && a.tier !== "NOT_A_LEAD";
    const inView = (r: (typeof rows)[number], v: ViewId) => {
      const a = r.a;
      switch (v) {
        case "leads": return isLead(a);
        case "hot": return a.tier === "HOT";
        case "untouched": return isLead(a) && r.st === "new" && !!r.first && Date.now() - Date.parse(r.first) > 48 * 3.6e6;
        case "waiting": return r.st === "attempting";
        case "booked": return r.st === "qualified";
        case "export": return a.isEu || a.category === "export_buyer";
        case "suppliers": return a.category === "supplier";
        case "competitors": return a.category.startsWith("competitor");
        default: return true;
      }
    };
    return { rows, inView, today };
  }, [d]);
  if (!d || !model) return null;

  const owners = [...new Set(d.book.accounts.map((a) => a.ownerId).filter(Boolean))] as string[];
  let rows = model.rows.filter((r) => model.inView(r, view) && (owner === "all" || r.a.ownerId === owner) && (tier === "all" || r.a.tier === tier)
    && (!q || `${r.a.name} ${r.a.city} ${r.people.map((p) => p.name).join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const val = (r: (typeof rows)[number]) => r.a.estAnnualInr?.high ?? -1;
  const cmp: Record<SortKey, (x: (typeof rows)[number], y: (typeof rows)[number]) => number> = {
    rank: (x, y) => x.rank - y.rank || (y.a.estAnnualInr?.high ?? 0) - (x.a.estAnnualInr?.high ?? 0), name: (x, y) => (x.a.name ?? "").localeCompare(y.a.name ?? ""),
    value: (x, y) => val(y) - val(x), next: (x, y) => (x.next?.due ?? x.next?.dueWindow?.to ?? "9").localeCompare(y.next?.due ?? y.next?.dueWindow?.to ?? "9"),
    last: (x, y) => (y.lastTouch ?? "").localeCompare(x.lastTouch ?? ""),
  };
  rows = rows.slice().sort((x, y) => cmp[sort.k](x, y) * sort.dir);
  const maxHigh = Math.max(1, ...rows.map((r) => r.a.estAnnualInr?.high ?? 0));
  const th = (k: SortKey, label: string) => <th aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}><button onClick={() => setSort((s) => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : 1 }))}>{label}{sort.k === k ? <Icon name="chevronDown" size={12} className={sort.dir === -1 ? "" : ""} /> : null}</button></th>;
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const sel = rows.filter((r) => picked.has(r.a.id));
  const exportRows = (list: typeof rows) => downloadCsv(`fair-companies-${view}.csv`, ["Company", "Category", "Tier", "Stage", "Owner", "People", "City", "Est. value low", "Est. value high", "Next promise", "Due"],
    list.map((r) => [r.a.name, CATEGORY[r.a.category], r.a.tier, r.st, r.a.ownerId, r.people.map((p) => p.name).join("; "), r.a.city, r.a.estAnnualInr?.low, r.a.estAnnualInr?.high, r.next?.what, r.next ? dueLabel(r.next).main : ""]));

  return (
    <div className="page">
      <div className="page-h">
        <div><h1>Companies</h1><p>{VIEWS.find((v) => v.id === view)!.hint}. Stages move by themselves: a send makes it Attempting, a reply Connected, a booking Meeting booked.</p></div>
        <div className="right">
          <span className="seg" role="group" aria-label="Layout"><button className={layout === "table" ? "on" : ""} onClick={() => pickLayout("table")}><Icon name="list" size={14} />Table</button><button className={layout === "board" ? "on" : ""} onClick={() => pickLayout("board")}><Icon name="board" size={14} />Board</button></span>
          <button className="btn sm" onClick={() => exportRows(rows)}><Icon name="download" size={14} />Export</button>
        </div>
      </div>
      <div className="views" role="tablist" aria-label="Saved views">
        {VIEWS.map((v) => <button key={v.id} role="tab" aria-selected={view === v.id} title={v.hint} className={`view-tab ${view === v.id ? "on" : ""}`} onClick={() => pickView(v.id)}>{v.label}<span className="count">{model.rows.filter((r) => model.inView(r, v.id)).length}</span></button>)}
      </div>
      <div className="toolbar">
        <div style={{ position: "relative", width: 240 }}><span style={{ position: "absolute", left: 9, top: 8, color: "var(--fg-faint)" }}><Icon name="search" size={14} /></span><input className="input" style={{ height: 28, paddingLeft: 30 }} placeholder="Filter by name, city, person" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <label className={`filter-pill ${owner !== "all" ? "set" : ""}`}>Owner: <select value={owner} onChange={(e) => setOwner(e.target.value)}><option value="all">anyone</option>{owners.map((o) => <option key={o} value={o}>{firstName(o)}</option>)}</select></label>
        <label className={`filter-pill ${tier !== "all" ? "set" : ""}`}>Tier: <select value={tier} onChange={(e) => setTier(e.target.value)}><option value="all">any</option>{["HOT", "WARM", "COLD", "NOT_A_LEAD"].map((t) => <option key={t} value={t}>{t === "NOT_A_LEAD" ? "not a lead" : t.toLowerCase()}</option>)}</select></label>
        {owner !== "all" || tier !== "all" || q ? <button className="btn ghost xs" onClick={() => { setOwner("all"); setTier("all"); setQ(""); }}>Clear</button> : null}
        <span className="muted small" style={{ marginLeft: "auto" }}>{rows.length} of {model.rows.length} · <Kbd>B</Kbd> board</span>
      </div>

      {rows.length === 0 ? <div className="card"><Empty icon="building" title="No companies in this view">Try another view, or clear the filters. Reps add companies by sending a card photo from the rep app or Telegram.</Empty></div> : layout === "table" ? (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr>
              <th className="chk"><input type="checkbox" aria-label="Select all" checked={picked.size > 0 && rows.every((r) => picked.has(r.a.id))} ref={(el) => { if (el) el.indeterminate = picked.size > 0 && !rows.every((r) => picked.has(r.a.id)); }} onChange={(e) => setPicked(e.target.checked ? new Set(rows.map((r) => r.a.id)) : new Set())} /></th>
              {th("name", "Company")}<th>Tier</th><th>Stage</th>{th("value", "Est. value / yr")}<th>Owner</th>{th("next", "Next promise")}{th("last", "Last touch")}<th>Met by</th>
            </tr></thead>
            <tbody>{rows.map((r, idx) => (
              <tr key={r.a.id} style={{ ["--i" as string]: idx } as React.CSSProperties} className={picked.has(r.a.id) ? "sel" : ""} onClick={() => go({ page: "company", id: r.a.id })} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") go({ page: "company", id: r.a.id }); if (e.key === "x") { e.preventDefault(); toggle(r.a.id); } }}>
                <td className="chk" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${r.a.name}`} checked={picked.has(r.a.id)} onChange={() => toggle(r.a.id)} /></td>
                <td><div className="cell-co"><CardThumb captureId={r.caps.find((c) => c.source === "photo")?.id} name={r.a.name} /><div className="grow"><b className="trunc" style={{ display: "block" }}>{r.a.name ?? r.a.companyDomain ?? "Unnamed"}</b><div className="cell-sub trunc">{[r.people.map((p) => p.name).filter(Boolean).join(", ") || "no named person", r.a.city].filter(Boolean).join(" · ")}</div></div></div></td>
                <td className="why-cell"><Tier tier={r.a.tier} />{r.a.scoreReasons.length ? <div className="why-pop" role="tooltip"><b style={{ color: "var(--fg)" }}>Why {r.a.tier === "NOT_A_LEAD" ? "not a lead" : r.a.tier?.toLowerCase()}</b>{r.a.scoreReasons.map((x) => { const m = x.match(/^([+-]\d+)\s+(.*)$/); return <div key={x} className={m?.[1]?.startsWith("-") ? "neg" : "pos"}><b>{m?.[1] ?? "·"}</b> {m?.[2] ?? x}</div>; })}</div> : null}</td>
                <td title={r.because}><Stage stage={r.st} /></td>
                <td>{r.a.estAnnualInr ? <><span className="mono">{inr(r.a.estAnnualInr.low)}–{inr(r.a.estAnnualInr.high)}</span><div className="valbar"><i style={{ left: `${(r.a.estAnnualInr.low / maxHigh) * 100}%`, width: `${Math.max(3, ((r.a.estAnnualInr.high - r.a.estAnnualInr.low) / maxHigh) * 100)}%` }} /></div></> : <span className="faint">—</span>}</td>
                <td>{r.a.ownerId ? <Who who={r.a.ownerId} sub={r.a.coOwners.length ? `+${r.a.coOwners.length}` : undefined} /> : <span className="faint">—</span>}</td>
                <td style={{ maxWidth: 240 }}>{r.next ? <><div className="trunc">{r.next.what}</div><div className={`cell-sub ${d.promiseStates[r.next.id] === "overdue" ? "late" : ""}`}>{dueLabel(r.next).main} · {dueLabel(r.next).sub}</div></> : <span className="faint">—</span>}</td>
                <td className="cell-sub">{r.lastTouch ? ago(r.lastTouch) : "never"}</td>
                <td><span className="row" style={{ gap: 2 }}>{r.met.map((m) => <span key={m} title={firstName(m)}><Who who={m} /></span>).slice(0, 1)}{r.met.length > 1 ? <span className="badge">+{r.met.length - 1}</span> : null}</span></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="board">
          {BOARD.filter((s) => s.id !== "settle" || rows.some((r) => r.st === "settle")).map((s) => {
            const col = rows.filter((r) => r.st === s.id);
            return (
              <div key={s.id} className="col">
                <div className="col-h"><i style={{ background: s.color }} />{s.label}<span className="count">{col.length}</span></div>
                {col.length === 0 ? <div className="muted small" style={{ padding: "8px 4px" }}>Nothing here</div> : col.map((r) => (
                  <button key={r.a.id} className="lc" onClick={() => go({ page: "company", id: r.a.id })}>
                    <div className="top"><CardThumb captureId={r.caps.find((c) => c.source === "photo")?.id} name={r.a.name} /><b className="grow trunc">{r.a.name}</b><Tier tier={r.a.tier} /></div>
                    <div className="cell-sub trunc">{r.people.map((p) => p.name).filter(Boolean).join(", ") || "no named person"}</div>
                    {r.a.estAnnualInr ? <div className="mono small">{inr(r.a.estAnnualInr.low)}–{inr(r.a.estAnnualInr.high)}/yr</div> : null}
                    <div className="row">{r.a.ownerId ? <Who who={r.a.ownerId} /> : null}<span className={`small ${r.overdue ? "late" : "muted"}`} style={{ marginLeft: "auto" }}>{r.next ? dueLabel(r.next).main : "no date"}</span></div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {picked.size ? (
        <div className="bulkbar" role="region" aria-label="Bulk actions">
          <b>{picked.size} selected</b>
          <button className="btn sm" onClick={() => exportRows(sel)}><Icon name="download" size={14} />Export CSV</button>
          <button className="btn sm" onClick={() => askAgent({ rep: "neha", text: `For each of these companies, say what's owed and draft the next follow-up from its owner: ${sel.map((r) => r.a.name).join("; ")}.`, send: true })}><Icon name="sparkle" size={14} />Draft follow-ups</button>
          <button className="btn sm icon" onClick={() => setPicked(new Set())} aria-label="Clear selection"><Icon name="x" size={14} /></button>
        </div>
      ) : null}
    </div>
  );
}
