import { Avatar, CardThumb, CountUp, Icon, Stage, Tier, type IconName } from "../ds.tsx";
import { REPS, firstName, istDay, istToday, plusDays, inr } from "../lib/format.ts";
import { askAgent, go, useData } from "./data.tsx";
import type { Item } from "./Inbox.tsx";
import Timeline from "./Timeline.tsx";

/*
 * Home: the morning view a sales head opens first (Linear's "My issues" + Vercel's overview).
 * One glance answers: how far into the follow-up window are we, what needs me, how is each rep doing,
 * and what just happened. Every number is from the lead book; sparklines are the last 14 days.
 */

function Spark({ data, tone = "accent" }: { data: number[]; tone?: "accent" | "green" | "red" }) {
  const w = 96, h = 28, max = Math.max(1, ...data);
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * w},${h - 2 - (v / max) * (h - 6)}`).join(" ");
  const area = `0,${h} ${pts} ${w},${h}`;
  return (
    <svg className={`spark ${tone}`} viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden>
      <polygon points={area} className="spark-a" />
      <polyline points={pts} className="spark-l" />
    </svg>
  );
}

function Ring({ value, max, label, sub }: { value: number; max: number; label: string; sub: string }) {
  const r = 34, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const late = p > 0.7;
  return (
    <div className="ring">
      <svg viewBox="0 0 84 84" width="84" height="84" aria-hidden>
        <circle cx="42" cy="42" r={r} className="ring-bg" />
        <circle cx="42" cy="42" r={r} className={`ring-fg ${late ? "late" : ""}`} strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 42 42)" />
      </svg>
      <div className="ring-c"><b><CountUp value={value} /></b><span>/{max}</span></div>
      <div><div className="ring-l">{label}</div><div className="muted small">{sub}</div></div>
    </div>
  );
}

export default function Home({ items }: { items: Item[] }) {
  const { d } = useData();
  if (!d) return null;
  const b = d.book, r = d.report, today = istToday();
  const days = Array.from({ length: 14 }, (_, i) => plusDays(today, i - 13));
  const perDay = (actions: string[]) => days.map((day) => b.ledger.filter((l) => actions.includes(l.action) && istDay(l.at) === day).length);
  const cards = perDay(["commit_capture", "log_note"]), sends = perDay(["send"]), kept = days.map((day) => b.ledger.filter((l) => l.action === "update_commitment" && /^done/.test(l.detail) && istDay(l.at) === day).length);
  const hour = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const q = (r.mix.byTier.HOT ?? 0) + (r.mix.byTier.WARM ?? 0);
  const urgent = items.slice(0, 5);
  const KICON: Record<string, IconName> = { approval: "send", question: "chat", conflict: "split", slipped: "clock", review: "alert", duplicate: "merge", cold: "snow" };
  const funnel = (["new", "attempting", "connected", "qualified"] as const).map((k) => ({ k, n: r.funnel[k] }));
  const fmax = Math.max(1, ...funnel.map((f) => f.n));
  const top = d.top.slice(0, 4);

  return (
    <div className="page home">
      <section className="hero">
        <div className="hero-l">
          <div className="hero-k">{d.fair.name} · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</div>
          <h1>{hello}, Neha.</h1>
          <p>{items.length ? <><b>{items.length} thing{items.length === 1 ? "" : "s"}</b> need{items.length === 1 ? "s" : ""} you{r.followUp.overdue ? <>, including <b className="late">{r.followUp.overdue} overdue promise{r.followUp.overdue === 1 ? "" : "s"}</b></> : null}. {r.captured.cards} cards became {r.captured.uniqueCompanies} companies; {q} are worth chasing.</> : <>Nothing needs you. Every buyer has one owner and every promise is on time.</>}</p>
          <div className="hero-a">
            <button className="btn primary" onClick={() => go({ page: "inbox" })}><Icon name="inbox" size={14} />Open inbox{items.length ? <span className="pill-n">{items.length}</span> : null}</button>
            <button className="btn" onClick={() => askAgent({ rep: "neha", text: "What should I do first today, and why? Three lines.", send: true })}><Icon name="sparkle" size={14} />What first?</button>
          </div>
        </div>
        <Ring value={Math.max(0, d.fair.dayOfWindow)} max={d.fair.windowDays} label="Follow-up window" sub={d.fair.dayOfWindow >= d.fair.windowDays ? "closing: chase the rest today" : `${d.fair.windowDays - d.fair.dayOfWindow} days left before leads go cold`} />
      </section>

      <section className="kpis">
        <Kpi icon="camera" label="Cards captured" value={r.captured.cards} sub={`${r.captured.uniquePeople} people · ${r.captured.duplicatesMerged} duplicates merged`} spark={cards} />
        <Kpi icon="sparkle" label="Worth chasing" value={q} sub={`${r.mix.byTier.HOT ?? 0} hot · ${r.mix.byTier.WARM ?? 0} warm`} spark={cards} />
        <Kpi icon="send" label="Messaged in 5 days" value={r.speed.pct5d} suffix="%" sub={`exhibitor average ${r.speed.benchmark.pct5d}%`} spark={sends} tone={r.speed.leads && r.speed.pct5d < r.speed.benchmark.pct5d ? "red" : "green"} bad={!!r.speed.leads && r.speed.pct5d < r.speed.benchmark.pct5d} />
        <Kpi icon="checkCircle" label="Promises kept" value={r.followUp.promisesDone} suffix={`/${r.followUp.promisesDone + r.followUp.promisesOpen}`} sub={r.followUp.overdue ? `${r.followUp.overdue} overdue` : `${r.followUp.dueIn2Days} due in 2 days`} spark={kept} tone="green" bad={r.followUp.overdue > 0} />
        <Kpi icon="chart" label="Cost per good lead" text={inr(r.costs.perQualifiedLead)} sub={`${inr(r.costs.perCard)} per card`} />
      </section>

      <div className="home-grid">
        <section className="panel">
          <header><h3>Needs you</h3><a href="#/inbox">All {items.length} →</a></header>
          {urgent.length === 0 ? <div className="muted small" style={{ padding: 14 }}>All clear.</div> : urgent.map((it) => (
            <button key={it.id} className="need" onClick={() => go({ page: "inbox" })}>
              <span className={`ix-ic ${it.kind}`}><Icon name={KICON[it.kind] ?? "alert"} size={13} /></span>
              <span className="grow"><span className="t trunc">{it.title}</span><span className="s trunc">{it.sub}</span></span>
              {it.when ? <span className={`small ${it.late ? "late" : "muted"}`}>{it.when}</span> : <Icon name="chevron" size={14} className="faint" />}
            </button>
          ))}
        </section>

        <section className="panel">
          <header><h3>Pipeline</h3><a href="#/companies">Companies →</a></header>
          <div className="mini-funnel">{funnel.map((f) => <div key={f.k} className="mf"><span><Stage stage={f.k} /></span><span className="tr"><i style={{ width: `${(100 * f.n) / fmax}%` }} /></span><b><CountUp value={f.n} /></b></div>)}</div>
          <div className="top-leads">{top.map((l) => { const caps = b.captures.filter((c) => c.accountId === l.accountId); return (
            <button key={l.accountId} className="tl-row" onClick={() => go({ page: "company", id: l.accountId })}>
              <CardThumb captureId={caps.find((c) => c.source === "photo")?.id} name={l.company} />
              <span className="grow"><b className="trunc">{l.company}</b><span className="muted small trunc">{l.people.join(", ") || "no named person"}</span></span>
              <Tier tier={l.tier} />
            </button>); })}</div>
        </section>

        <section className="panel">
          <header><h3>Team</h3><a href="#/promises">Promises →</a></header>
          <div className="team">{REPS.map((rep) => {
            const owns = b.accounts.filter((a) => a.ownerId === rep && a.tier && a.tier !== "NOT_A_LEAD").length;
            const mine = r.byRep.find((x) => x.rep === rep);
            const pct = mine && mine.total ? Math.round((100 * mine.kept) / mine.total) : 0;
            return (
              <div key={rep} className="tm">
                <Avatar who={rep} size="lg" />
                <div className="grow"><b>{firstName(rep)}</b><div className="muted small">{owns} lead{owns === 1 ? "" : "s"} · {mine?.open ?? 0} open promise{mine?.open === 1 ? "" : "s"}</div></div>
                <div className="tm-r">{mine?.overdue ? <span className="badge red">{mine.overdue} late</span> : null}<div className="tm-bar" title={`${pct}% of promises kept`}><i style={{ width: `${pct}%` }} /></div><span className="muted small">{mine?.total ? `${pct}% kept` : "no promises"}</span></div>
              </div>
            );
          })}</div>
        </section>

        <section className="panel span2">
          <header><h3>Just now</h3><a href="#/settings/audit">Audit log →</a></header>
          <div style={{ padding: "4px 14px 12px" }}><Timeline limit={8} filters={false} /></div>
        </section>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, text, suffix, sub, spark, tone = "accent", bad }: { icon: IconName; label: string; value?: number; text?: string; suffix?: string; sub: string; spark?: number[]; tone?: "accent" | "green" | "red"; bad?: boolean }) {
  return (
    <div className={`kpi ${bad ? "bad" : ""}`}>
      <div className="kpi-h"><span className="kpi-ic"><Icon name={icon} size={14} /></span>{label}</div>
      <div className="kpi-v"><span>{text ?? <><CountUp value={value ?? 0} />{suffix ? <small>{suffix}</small> : null}</>}</span>{spark ? <Spark data={spark} tone={tone} /> : null}</div>
      <div className="kpi-s">{sub}</div>
    </div>
  );
}
