import { useState } from "react";
import { Avatar, CoLogo, Empty, Icon, Tier } from "../ds.tsx";
import { CATEGORY, downloadCsv, firstName, fmtDate } from "../lib/format.ts";
import { go, useData } from "./data.tsx";

/* Everyone met, one row per person (Sansan's contact list): their company, how to reach them (and
   whether the channel is confirmed), who on our team met them, and when. Duplicates are merged on a hard
   key, so a person met by two reps appears once, with both reps. */

export default function People() {
  const { d } = useData();
  const [q, setQ] = useState("");
  const [rep, setRep] = useState("all");
  if (!d) return null;
  const b = d.book;
  const rows = b.contacts.map((c) => {
    const a = b.accounts.find((x) => x.id === c.accountId);
    const caps = b.captures.filter((x) => c.captureIds.includes(x.id)).sort((x, y) => x.capturedAt.localeCompare(y.capturedAt));
    return { c, a, first: caps[0]?.capturedAt ?? null, cards: caps.length };
  }).filter((r) => (rep === "all" || r.c.capturedBy.includes(rep)) && (!q || `${r.c.name} ${r.c.title} ${r.a?.name} ${r.c.city}`.toLowerCase().includes(q.toLowerCase())))
    .sort((x, y) => (y.first ?? "").localeCompare(x.first ?? ""));
  return (
    <div className="page">
      <div className="page-h">
        <div><h1>People</h1><p>Everyone the team met. A person met by two reps appears once, with both reps listed and both cards kept.</p></div>
        <div className="right"><button className="btn sm" onClick={() => downloadCsv("fair-people.csv", ["Name", "Title", "Company", "Category", "Mobile", "Email", "City", "Met by", "First met", "WhatsApp OK", "Opted out"], rows.map((r) => [r.c.name, r.c.title, r.a?.name, r.a ? CATEGORY[r.a.category] : "", r.c.mobiles[0], r.c.emails[0], r.c.city, r.c.capturedBy.map(firstName).join("; "), r.first?.slice(0, 10), r.c.whatsappOptIn ? "yes" : "no", r.c.optOut ? "yes" : "no"]))}><Icon name="download" size={14} />Export</button></div>
      </div>
      <div className="toolbar">
        <div style={{ position: "relative", width: 260 }}><span style={{ position: "absolute", left: 9, top: 8, color: "var(--fg-faint)" }}><Icon name="search" size={14} /></span><input className="input" style={{ height: 28, paddingLeft: 30 }} placeholder="Filter by name, title, company, city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <span className="seg">{["all", "neha", "anil", "deepak", "ravi"].map((r) => <button key={r} className={rep === r ? "on" : ""} onClick={() => setRep(r)}>{r === "all" ? "Everyone" : `Met by ${firstName(r)}`}</button>)}</span>
        <span className="muted small" style={{ marginLeft: "auto" }}>{rows.length} people</span>
      </div>
      {rows.length === 0 ? <div className="card"><Empty icon="people" title="Nobody here yet">Cards sent from the rep app or Telegram become people here.</Empty></div> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Name</th><th>Company</th><th>Reach</th><th>Met by</th><th>First met</th><th>Cards</th></tr></thead>
            <tbody>{rows.map(({ c, a, first, cards }) => (
              <tr key={c.id} onClick={() => go({ page: "person", id: c.id })} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && go({ page: "person", id: c.id })}>
                <td><div className="cell-co"><span className="avatar lg" style={{ background: "var(--bg-muted)", color: "var(--fg-2)", border: "1px solid var(--border)" }}>{(c.name ?? "?").split(/\s+/).map((x) => x[0]).join("").slice(0, 2)}</span><div><b>{c.name ?? "Unnamed"}</b>{c.nameNative ? <span className="indic muted"> {c.nameNative}</span> : null}<div className="cell-sub">{c.title ?? "—"}</div></div></div></td>
                <td>{a ? <div className="row"><CoLogo name={a.name} /><div><div>{a.name}</div><div className="cell-sub row" style={{ gap: 6 }}>{CATEGORY[a.category]}<Tier tier={a.tier} /></div></div></div> : "—"}</td>
                <td className="small">{c.emails[0] ? <div className="mono trunc" style={{ maxWidth: 220 }}>{c.emails[0]}</div> : null}{c.mobiles[0] ? <div className="mono">{c.mobiles[0]}</div> : c.maskedPhones[0] ? <div className="mask muted">{c.maskedPhones[0].replace(/X/gi, "•")} <span className="badge amber">hidden</span></div> : null}{c.optOut ? <span className="badge red">opted out</span> : c.whatsappOptIn ? <span className="badge green">WhatsApp OK</span> : null}</td>
                <td><span className="row" style={{ gap: 3 }}>{c.capturedBy.map((r) => <Avatar key={r} who={r} />)}<span className="cell-sub" style={{ marginLeft: 4 }}>{c.capturedBy.map(firstName).join(", ")}</span></span></td>
                <td className="cell-sub">{first ? fmtDate(first) : "—"}</td>
                <td className="cell-sub">{cards}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
