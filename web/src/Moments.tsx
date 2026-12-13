import { CountUp, Icon, Tier, zoom } from "./ds.tsx";
import { firstName, fmtDate, inr } from "./lib/format.ts";

/*
 * Signature moments: what the agent did, shown the instant it happens, with the proof beside each result.
 * Built from the real tool results (read_card, record_capture, draft_followup, log_reply), never from
 * the model's prose. Used in the rep app and in the desk's agent panel.
 */

type Phone = { display?: string; kind?: string; e164?: string | null; stdCity?: string | null; issues?: string[] };
export interface ReadOut { captureId: string; alreadyRead?: boolean; phones?: Phone[]; emails?: { email: string; freeMail?: boolean; issues?: string[] }[]; gstin?: { value: string; valid: boolean } | null; warnings?: string[]; card?: { name?: string | null; nameNative?: string | null; title?: string | null; company?: string | null; city?: string | null; website?: string | null; cardCount?: number; disagreements?: string[] } }
export interface RecordOut { personDecision?: string; accountDecision?: string; commitments?: { id: string; what: string; due: string | null; window: { from: string; to: string } | null; rule: string; ambiguous: boolean; promisedBy: string }[]; score?: { tier: string; points: number; reasons: string[]; estAnnualValueInr?: { low: number; high: number } | null }; conflict?: { reps: string[]; detail: string } | null; routing?: string; needsFromRep?: string[]; quantityChecks?: string[]; proposals?: string[] }
export interface DraftOut { outboxId?: string; allowed?: boolean; blocks?: string[]; approvers?: string[]; why?: string[]; groundedFacts?: string[]; factsNotFoundInNotes?: string[] }

const I = (i: number) => ({ ["--i" as string]: i } as React.CSSProperties);

export function CaptureMoment({ read, record }: { read: ReadOut; record?: RecordOut }) {
  const c = read.card ?? {};
  const src = `/api/photo/${read.captureId}`;
  const rows: { k: string; v: React.ReactNode; tag?: React.ReactNode }[] = [];
  if (c.name) rows.push({ k: "Name", v: <b>{c.name}{c.nameNative ? <span className="indic muted"> {c.nameNative}</span> : null}</b>, tag: c.disagreements?.some((x) => /name/i.test(x)) ? <span className="mtag warn">reads disagreed</span> : <span className="mtag ok">✓ both reads</span> });
  else rows.push({ k: "Name", v: <span className="muted">none printed</span>, tag: <span className="mtag">no person invented</span> });
  if (c.title) rows.push({ k: "Title", v: c.title });
  if (c.company) rows.push({ k: "Company", v: c.company });
  for (const p of read.phones ?? []) rows.push(p.e164
    ? { k: p.kind === "mobile" ? "Mobile" : p.kind === "landline" ? "Landline" : "Phone", v: <span className="mono">{p.display}</span>, tag: <span className="mtag ok">✓ {p.kind === "mobile" ? "valid mobile" : p.stdCity ? `STD ${p.stdCity}` : "valid"}</span> }
    : { k: "Phone", v: <span className="mono mask">{(p.display ?? "").replace(/X/gi, "•")}</span>, tag: <span className="mtag warn">hidden · never guessed</span> });
  for (const e of read.emails ?? []) rows.push({ k: "Email", v: <span className="mono">{e.email}</span>, tag: e.freeMail ? <span className="mtag info">free-mail · not a company key</span> : <span className="mtag ok">✓ company domain</span> });
  if (read.gstin) rows.push({ k: "GSTIN", v: <span className="mono">{read.gstin.value}</span>, tag: read.gstin.valid ? <span className="mtag ok">✓ checksum</span> : <span className="mtag warn">failed checksum</span> });
  if (c.city) rows.push({ k: "City", v: c.city });
  const s = record?.score;
  const merged = record?.personDecision && /merged/.test(record.personDecision);
  return (
    <div className="moment cap-m">
      <div className="mh"><Icon name="camera" size={14} />Card read<span className="faint">· two independent reads, then code checks</span></div>
      <div className="cap-grid">
        <button className="scan" onClick={() => zoom(src, c.company ?? c.name ?? undefined)} aria-label="Open the card photo">
          <img src={src} alt="" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
          <span className="scanline" aria-hidden />
        </button>
        <dl className="mfields">{rows.map((r, i) => <div key={i} className="mf-row" style={I(i)}><dt>{r.k}</dt><dd>{r.v}{r.tag}</dd></div>)}</dl>
      </div>
      {read.warnings?.length ? <div className="mwarn">{read.warnings.map((w) => <div key={w}><Icon name="alert" size={12} /> {w}</div>)}</div> : null}
      {record ? (
        <div className="decide">
          <div className="dh">What the code decided</div>
          <div className="dline" style={I(0)}><Icon name={merged ? "merge" : "people"} size={13} />{merged ? <>Same person as someone already in the book: <b>merged</b> <span className="muted">({record.personDecision?.replace(/^merged into \S+ /, "")})</span></> : <>New person <span className="muted">· {record.personDecision?.replace(/^new contact \S+ /, "")}</span></>}</div>
          {s ? (
            <div className="dscore" style={I(1)}>
              <div className="ds-top"><Tier tier={s.tier} /><span className="ds-pts"><CountUp value={s.points} ms={900} /> pts</span>{s.estAnnualValueInr ? <span className="mono muted">{inr(s.estAnnualValueInr.low)}–{inr(s.estAnnualValueInr.high)}/yr</span> : null}</div>
              <div className="ds-reasons">{s.reasons.map((r, i) => { const m = r.match(/^([+-]\d+)\s+(.*)$/); return <span key={r} className={`ds-r ${m?.[1]?.startsWith("-") ? "neg" : "pos"}`} style={I(i + 2)}><b>{m?.[1] ?? "·"}</b>{m?.[2] ?? r}</span>; })}</div>
            </div>
          ) : null}
          {record.commitments?.length ? <div className="dpromises" style={I(4)}>{record.commitments.map((p) => <span key={p.id} className={`dp ${p.ambiguous ? "amb" : ""}`}><Icon name="calendar" size={12} />{p.what}<b>{p.due ? fmtDate(p.due) : p.window ? `${fmtDate(p.window.from)}–${fmtDate(p.window.to)}` : "no date"}</b>{p.ambiguous ? <em>to confirm</em> : null}<span className="muted">{firstName(p.promisedBy)}</span></span>)}</div> : null}
          {record.conflict ? <div className="dconflict" style={I(5)}><Icon name="split" size={13} /><b>Two reps on one buyer.</b> {record.conflict.reps.map(firstName).join(" and ")} both met them, so every message waits until Neha decides who leads.</div> : null}
          {record.routing && record.routing !== "sales follow-up" ? <div className="dline" style={I(6)}><Icon name="shield" size={13} />{record.routing}</div> : null}
          {record.needsFromRep?.length ? <div className="dneeds" style={I(7)}>{record.needsFromRep.map((n) => <div key={n}><Icon name="chat" size={12} /> {n}</div>)}</div> : null}
        </div>
      ) : <div className="decide pending"><span className="dots"><i /><i /><i /></span>Checking duplicates, dates, owner and score…</div>}
    </div>
  );
}

export function DraftMoment({ out, body, subject, to }: { out: DraftOut; body?: string; subject?: string; to?: string }) {
  const checks: { ok: boolean; text: string }[] = [];
  checks.push(out.groundedFacts?.length ? { ok: true, text: `Built on ${out.groundedFacts.length} booth fact${out.groundedFacts.length === 1 ? "" : "s"}, each found in the card or notes` } : { ok: false, text: "Cites no booth fact" });
  if (out.factsNotFoundInNotes?.length) checks.push({ ok: false, text: `Removed ${out.factsNotFoundInNotes.length} claim${out.factsNotFoundInNotes.length === 1 ? "" : "s"} not in the notes: ${out.factsNotFoundInNotes.join("; ")}` });
  for (const b of out.blocks ?? []) checks.push({ ok: false, text: b });
  if (out.allowed) checks.push({ ok: true, text: "Passes the send policy: no price, no unapproved claims, cooldown respected, consent in place" });
  return (
    <div className={`moment draft-m ${out.allowed ? "" : "blocked"}`}>
      <div className="mh"><Icon name="edit" size={14} />Draft {out.allowed ? "ready for approval" : "blocked by the policy"}{out.outboxId ? <span className="faint mono">· {out.outboxId}</span> : null}</div>
      {body ? <div className="mdraft">{to ? <div className="muted small">To {to}</div> : null}{subject ? <b>{subject}</b> : null}<p>{body}</p></div> : null}
      <ul className="checks">{checks.map((c, i) => <li key={i} className={c.ok ? "ok" : "no"} style={I(i)}><span>{c.ok ? "✓" : "✕"}</span>{c.text}</li>)}</ul>
      {out.groundedFacts?.length ? <div className="facts">{out.groundedFacts.map((f) => <span key={f} className="fact"><Icon name="check" size={11} />{f}</span>)}</div> : null}
      {out.allowed && out.approvers?.length ? <div className="approvers"><span className="label">Must approve</span>{out.approvers.map((a) => <span key={a} className="badge accent">{firstName(a)}</span>)}{out.why?.length ? <span className="muted small">{out.why.join(" · ")}</span> : null}</div> : null}
    </div>
  );
}

export function ReplyMoment({ out }: { out: { account?: string; stage?: string; because?: string; optedOut?: { contactId: string; withdrawn: string[] } | null; snoozesLifted?: string[] } }) {
  return (
    <div className={`moment reply-m ${out.optedOut ? "blocked" : ""}`}>
      <div className="mh"><Icon name={out.optedOut ? "pause" : "chat"} size={14} />{out.optedOut ? "Opt-out recorded" : "Reply logged"}{out.account ? <span className="faint">· {out.account}</span> : null}</div>
      <div className="stage-jump"><span className="badge">before</span><Icon name="chevron" size={14} /><span className={`badge ${out.optedOut ? "red" : "blue"}`}><span className="dot" />{out.stage}</span><span className="muted small">{out.because}</span></div>
      {out.optedOut ? <div className="small">Nobody on the team will message them again, on any channel{out.optedOut.withdrawn.length ? `; ${out.optedOut.withdrawn.length} open draft(s) withdrawn` : ""}.</div> : <div className="small muted">Reminders to chase stop{out.snoozesLifted?.length ? `; ${out.snoozesLifted.length} snoozed promise(s) are back` : ""}.</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ turning streamed results into moments */
export type Moment = { kind: "moment"; read?: ReadOut; record?: RecordOut; draft?: DraftOut; reply?: Parameters<typeof ReplyMoment>[0]["out"] };
/** Add a tool result to a conversation log: a new card read starts a moment; its decision completes it. */
export function withResult<M extends { kind: string }>(log: (M | Moment)[], tool: string | undefined, output: unknown): (M | Moment)[] {
  if (!output || typeof output !== "object") return log;
  const o = output as Record<string, unknown>;
  if (tool === "read_card" && o.captureId && !o.alreadyRead) return [...log, { kind: "moment", read: o as unknown as ReadOut }];
  if ((tool === "record_capture" || tool === "log_note") && o.score) {
    const i = [...log].map((m, j) => [m, j] as const).reverse().find(([m]) => m.kind === "moment" && (m as Moment).read && !(m as Moment).record)?.[1];
    if (i === undefined) return log;
    return log.map((m, j) => (j === i ? { ...(m as Moment), record: o as RecordOut } : m));
  }
  if (tool === "draft_followup" && "allowed" in o) return [...log, { kind: "moment", draft: o as DraftOut }];
  if (tool === "log_reply" && o.logged) return [...log, { kind: "moment", reply: o as Moment["reply"] }];
  return log;
}
export function MomentView({ m, outbox }: { m: Moment; outbox?: { id: string; body: string; subject?: string; to: string }[] }) {
  if (m.read) return <CaptureMoment read={m.read} record={m.record} />;
  if (m.draft) { const o = outbox?.find((x) => x.id === m.draft!.outboxId); return <DraftMoment out={m.draft} body={o?.body} subject={o?.subject} to={o?.to} />; }
  if (m.reply) return <ReplyMoment out={m.reply} />;
  return null;
}
