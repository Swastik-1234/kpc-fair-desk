import { Avatar, CoLogo, Empty, Icon, Tier, Who } from "../ds.tsx";
import { CATEGORY, ago, firstName, fmtDate } from "../lib/format.ts";
import { askAgent, go, useData } from "./data.tsx";
import { CardEvidence, PromiseList } from "./Company.tsx";
import Timeline from "./Timeline.tsx";

/* A person (Sansan's person page): how to reach them and how each channel is known, every card ever
   exchanged with them in date order (the card history), who on our team met them, and their colleagues. */

export default function Person({ id }: { id: string }) {
  const { d } = useData();
  if (!d) return null;
  const b = d.book;
  const c = b.contacts.find((x) => x.id === id);
  if (!c) return <div className="page"><Empty icon="people" title="This person isn't in the book">They may have been merged into another record. <a href="#/people">Back to People</a></Empty></div>;
  const a = b.accounts.find((x) => x.id === c.accountId);
  const caps = b.captures.filter((x) => c.captureIds.includes(x.id)).sort((x, y) => x.capturedAt.localeCompare(y.capturedAt));
  const colleagues = b.contacts.filter((x) => x.accountId === c.accountId && x.id !== c.id);
  const promises = b.commitments.filter((x) => x.contactId === c.id || (x.accountId === c.accountId && !x.contactId));
  const ids = new Set([c.id, ...caps.map((x) => x.id), ...b.outbox.filter((o) => o.contactId === c.id).map((o) => o.id)]);
  const src = (v: string) => c.fieldSources?.[v];
  const Prov = ({ v }: { v: string }) => { const s = src(v); const k = s?.source ?? "card"; const ok = s?.verified ?? true;
    return <span className={`prov ${ok ? "ok" : "warn"}`} title={ok ? "both reads agreed, or a person confirmed it" : "the two reads disagreed: suggested, not confirmed"}>{ok ? "✓ " : "? "}{k === "card" ? "card" : k === "voice" ? "voice note" : k === "rep" ? `typed by ${s?.by ? firstName(s.by) : "rep"}` : "research"}</span>; };
  return (
    <div className="rec">
      <aside className="rec-side">
        <div className="rec-id">
          <span className="avatar lg" style={{ width: 44, height: 44, fontSize: 15, background: "var(--bg-muted)", color: "var(--fg-2)", border: "1px solid var(--border)" }}>{(c.name ?? "?").split(/\s+/).map((x) => x[0]).join("").slice(0, 2)}</span>
          <div><h1>{c.name ?? "Unnamed"}{c.nameNative ? <span className="indic muted" style={{ fontWeight: 400 }}> {c.nameNative}</span> : null}</h1><div className="sub">{c.title ?? "Title not on the card"}{a ? <> at <a href={`#/companies/${a.id}`}>{a.name}</a></> : null}</div></div>
          <div className="row wrap">{a ? <span className="badge">{CATEGORY[a.category]}</span> : null}{a ? <Tier tier={a.tier} /> : null}{c.optOut ? <span className="badge red">Opted out</span> : c.whatsappOptIn ? <span className="badge green">WhatsApp OK</span> : <span className="badge">Email only</span>}</div>
          {!c.doNotContact && a ? <div className="rec-actions"><button className="btn primary sm" onClick={() => askAgent({ rep: a.ownerId ?? "neha", text: `Draft the next follow-up to ${c.name} at ${a.name}.`, send: true })}><Icon name="sparkle" size={14} />Draft follow-up</button><button className="btn sm" onClick={() => askAgent({ rep: a.ownerId ?? "neha", text: `${c.name} (${a.name}) replied: ` })}><Icon name="chat" size={14} />Log reply</button></div> : null}
        </div>
        <div>
          <div className="section-h">Reach</div>
          <div className="attrs">
            {c.mobiles.map((m) => <div key={m} className="attr"><span><Icon name="phone" size={13} />Mobile</span><span className="mono">{m}<Prov v={m} /></span></div>)}
            {!c.mobiles.length && c.maskedPhones.map((m) => <div key={m} className="attr"><span><Icon name="phone" size={13} />Mobile</span><span><span className="mask">{m.replace(/X/gi, "•")}</span><span className="prov warn">hidden · asked {c.capturedBy.map(firstName).join(", ")}</span></span></div>)}
            {c.emails.map((e) => <div key={e} className="attr"><span><Icon name="mail" size={13} />Email</span><span className="mono trunc">{e}<Prov v={e} /></span></div>)}
            {c.landlines.map((l) => <div key={l} className="attr"><span>Landline</span><span className="mono">{l}</span></div>)}
            {c.city ? <div className="attr"><span>City</span><span>{c.city}</span></div> : null}
            <div className="attr"><span>Why we hold this</span><span className="small">{c.purpose}</span></div>
            {c.optOut ? <div className="attr"><span>Opt-out</span><span className="late small">{ago(c.optOut.at)} · {c.optOut.evidence}</span></div> : null}
          </div>
        </div>
        <div>
          <div className="section-h">Who knows them</div>
          <div className="stack" style={{ gap: 8 }}>{c.capturedBy.map((r) => { const first = caps.find((x) => x.capturedBy === r); return <div key={r} className="row"><Avatar who={r} /><div><b style={{ fontWeight: 500 }}>{firstName(r)}</b>{a?.ownerId === r ? <span className="badge" style={{ marginLeft: 6 }}>owner</span> : null}<div className="muted small">{first ? `exchanged cards ${fmtDate(first.capturedAt)}` : "met them"}</div></div></div>; })}</div>
        </div>
        {colleagues.length ? <div><div className="section-h">Colleagues at {a?.name}</div><div className="stack" style={{ gap: 6 }}>{colleagues.map((x) => <button key={x.id} className="ot-p" onClick={() => go({ page: "person", id: x.id })}><CoLogo name={x.name} /><span className="grow"><b style={{ fontWeight: 500 }}>{x.name}</b><div className="muted small">{x.title ?? ""}</div></span><span className="knows">{x.capturedBy.map((r) => <Avatar key={r} who={r} />)}</span></button>)}</div></div> : null}
      </aside>
      <section className="rec-main">
        <div className="rec-body">
          <div>
            <div className="section-h">Card history · {caps.length}<span className="faint" style={{ textTransform: "none", fontWeight: 400 }}>· every card exchanged with them, oldest first</span></div>
            <div className="stack">{caps.length ? caps.map((x) => <CardEvidence key={x.id} cap={x} />) : <div className="muted">No card: recorded from a note.</div>}</div>
          </div>
          <div><div className="section-h">Promises</div><PromiseList promises={promises} showAll /></div>
          <div><div className="section-h">Activity</div><Timeline ids={ids} filters={false} /></div>
          {a ? <div className="muted small">Owner: <Who who={a.ownerId ?? "neha"} /></div> : null}
        </div>
      </section>
    </div>
  );
}
