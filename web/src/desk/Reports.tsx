import { Donut, Icon, Tier, Who } from "../ds.tsx";
import { CATEGORY, firstName, inr } from "../lib/format.ts";
import { askAgent, useData } from "./data.tsx";
import { Metric } from "./Inbox.tsx";

/* The event ROI report (iCapture, Blinq): speed to lead against the exhibitor benchmark, the funnel by
   stage, promises kept by rep, cost per card and per lead, who came and what they asked for, and lessons
   for the next fair. Every number is computed from the lead book. */

const PRODUCT: Record<string, string> = { impeller: "Pump impellers", pump_casing: "Pump casings", valve_body: "Valve bodies", shaft: "Machined shafts", flange: "Flanges & couplings", tractor_part: "Tractor / agri castings", auto_part: "Auto brackets & levers" };

function Bars({ data, labels }: { data: Record<string, number>; labels: Record<string, string> }) {
  const e = Object.entries(data).sort((a, b) => b[1] - a[1]);
  if (!e.length) return <div className="muted">No data yet.</div>;
  const max = Math.max(1, ...e.map((x) => x[1]));
  return <div className="bars">{e.map(([k, v]) => <div key={k} className="bar"><span className="trunc">{labels[k] ?? k}</span><span className="tr"><i style={{ width: `${(100 * v) / max}%` }} /></span><b>{v}</b></div>)}</div>;
}

export default function Reports() {
  const { d } = useData();
  if (!d) return null;
  const r = d.report;
  const q = (r.mix.byTier.HOT ?? 0) + (r.mix.byTier.WARM ?? 0);
  const fmax = Math.max(1, r.funnel.new + r.funnel.attempting + r.funnel.connected + r.funnel.qualified);
  const cum = { new: r.funnel.new + r.funnel.attempting + r.funnel.connected + r.funnel.qualified, attempting: r.funnel.attempting + r.funnel.connected + r.funnel.qualified, connected: r.funnel.connected + r.funnel.qualified, qualified: r.funnel.qualified };
  return (
    <div className="page">
      <div className="page-h">
        <div><h1>Fair report</h1><p>{d.fair.name} · {r.captured.cards} cards · generated {new Date(r.generatedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST</p></div>
        <div className="right"><button className="btn sm" onClick={() => askAgent({ rep: "neha", text: "Write the post-fair report for management, with lessons for the next fair.", send: true })}><Icon name="sparkle" size={14} />Write it up</button><button className="btn sm" onClick={() => print()}><Icon name="download" size={14} />Print / PDF</button></div>
      </div>
      <div className="metrics">
        <Metric label="Cards → people → companies" v={`${r.captured.cards} → ${r.captured.uniquePeople} → ${r.captured.uniqueCompanies}`} h={`${r.captured.duplicatesMerged} duplicates merged`} />
        <Metric label="Worth chasing" v={q} h={`${r.mix.byTier.HOT ?? 0} hot · ${r.mix.byTier.WARM ?? 0} warm`} />
        <Metric label="Cost per card" v={inr(r.costs.perCard)} h={`₹${(r.costs.stallInr / 1e5).toFixed(1)} L stall`} />
        <Metric label="Cost per good lead" v={inr(r.costs.perQualifiedLead)} h={`${inr(r.costs.perHotLead)} per hot lead`} />
        <Metric label="Promises kept" v={`${r.followUp.promisesDone}/${r.followUp.promisesDone + r.followUp.promisesOpen}`} bad={r.followUp.overdue > 0} h={`${r.followUp.overdue} overdue`} />
      </div>
      <div className="rgrid">
        <div className="card"><div className="card-h"><h3>Speed to lead</h3><span className="muted small">card → first message, hot and warm leads</span></div><div className="card-b bench">
          {[{ l: "Within 24 hours", p: r.speed.pct24h, n: r.speed.within24h }, { l: "Within 5 days", p: r.speed.pct5d, n: r.speed.within5d, mark: r.speed.benchmark.pct5d }].map((x) => (
            <div key={x.l} className="bench-row">
              <div className="t"><span>{x.l}</span><span className="muted">{x.n}/{r.speed.leads}</span><b className={x.mark != null && x.p < x.mark ? "late" : ""}>{x.p}%</b></div>
              <div className="meter"><i className={x.mark != null && x.p < x.mark ? "bad" : ""} style={{ width: `${Math.max(1, x.p)}%` }} />{x.mark != null ? <b style={{ left: `${x.mark}%` }} /> : null}</div>
              {x.mark != null ? <div className="lbl"><span style={{ left: `${x.mark}%` }}>exhibitor average {x.mark}%</span></div> : null}
            </div>
          ))}
          <div className="muted small">{r.speed.medianHours !== null ? `Median ${r.speed.medianHours} h from card to first message. ` : ""}Only 22% of exhibitors answer within 24–48 h, and 62% of leads hear back within 5 days (EXHIBITOR lead survey).</div>
        </div></div>
        <div className="card"><div className="card-h"><h3>Funnel</h3><span className="muted small">stages move on real events</span></div><div className="card-b funnel">
          {(["new", "attempting", "connected", "qualified"] as const).map((k) => <div key={k} className="fstep"><span>{{ new: "Captured", attempting: "Messaged", connected: "Replied", qualified: "Meeting booked" }[k]}</span><span className="tr"><i style={{ width: `${(100 * cum[k]) / fmax}%` }} /></span><b className="mono">{cum[k]}</b></div>)}
          <div className="muted small">{r.funnel.disqualified} kept but never chased: suppliers, competitors, opted out.</div>
        </div></div>
        <div className="card"><div className="card-h"><h3>Promises by rep</h3></div><div className="card-b">
          <table className="tbl" style={{ border: 0 }}><thead><tr><th>Rep</th><th>Kept</th><th>Overdue</th><th>Open</th></tr></thead><tbody>{r.byRep.map((x) => <tr key={x.rep} style={{ cursor: "default" }}><td><Who who={x.rep} /></td><td className="mono">{x.kept}/{x.total}{x.keptLate ? <span className="cell-sub"> · {x.keptLate} late</span> : null}</td><td className={`mono ${x.overdue ? "late" : ""}`}>{x.overdue}</td><td className="mono">{x.open}</td></tr>)}</tbody></table>
        </div></div>
        <div className="card"><div className="card-h"><h3>Who came</h3></div><div className="card-b"><Donut data={r.mix.byCategory} labels={CATEGORY} colors={{ buyer: "var(--accent)", export_buyer: "#7c3aed", supplier: "var(--amber)", competitor: "var(--red)", competitor_channel: "#f97316", service_provider: "var(--fg-faint)", unknown: "#94a3b8" }} /></div></div>
        <div className="card"><div className="card-h"><h3>What they asked for</h3><span className="muted small">matched to our product list</span></div><div className="card-b"><Bars data={r.productAsks} labels={PRODUCT} /></div></div>
        <div className="card"><div className="card-h"><h3>Lessons for the next fair</h3><span className="muted small">computed from what went wrong here</span></div><div className="card-b">{r.lessons.length ? <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>{r.lessons.map((l) => <li key={l}>{l}</li>)}</ol> : <div className="muted">Not enough data yet.</div>}</div></div>
      </div>
      <div className="card"><div className="card-h"><h3>Top leads</h3></div>
        <table className="tbl" style={{ border: 0 }}><thead><tr><th>#</th><th>Company</th><th>Tier</th><th>Owner</th><th>What was promised</th></tr></thead>
          <tbody>{r.topLeads.map((l) => <tr key={l.accountId} onClick={() => { location.hash = `#/companies/${l.accountId}`; }}><td className="mono cell-sub">{l.rank}</td><td>{l.company}</td><td><Tier tier={l.tier} /></td><td>{firstName(l.owner)}</td><td className="cell-sub">{l.promises.join("; ") || "—"}</td></tr>)}</tbody></table>
      </div>
      {r.competitorIntel.length || r.suppliers.length ? <div className="rgrid">
        <div className="card"><div className="card-h"><h3>Competitor intel</h3></div><div className="card-b stack" style={{ gap: 6 }}>{r.competitorIntel.length ? r.competitorIntel.map((x) => <div key={x}>{x}</div>) : <span className="muted">None recorded.</span>}</div></div>
        <div className="card"><div className="card-h"><h3>Suppliers for purchase</h3></div><div className="card-b stack" style={{ gap: 6 }}>{r.suppliers.length ? r.suppliers.map((x) => <div key={x}>{x}</div>) : <span className="muted">None recorded.</span>}</div></div>
      </div> : null}
    </div>
  );
}
