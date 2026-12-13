import { Fragment, useState } from "react";
import { Avatar, Icon, type IconName } from "../ds.tsx";
import { firstName, fmtDateTime, fmtTime, istDay } from "../lib/format.ts";
import { lookups, useData, type Ledger } from "./data.tsx";

/* The append-only ledger as a timeline, grouped by day, with type filters (Attio, HubSpot). Every line is
   something that happened in code (a record written, a draft checked, a send), not a model's summary. */

const REPS = ["neha", "anil", "deepak", "ravi"];
type Tone = "" | "ok" | "warn" | "bad" | "ac";
export function describe(e: Ledger): { verb: string; detail?: string; tone: Tone; icon: IconName } {
  const d = e.detail;
  switch (e.action) {
    case "commit_capture": { const tier = d.match(/tier (\w+)/)?.[1]; const merged = /merged into/.test(d); const n = Number(d.match(/(\d+) promises?/)?.[1] ?? 0);
      return { verb: merged ? "added a second card for" : "captured a card for", detail: [merged ? "same person, matched on a hard key" : null, tier ? `scored ${tier === "NOT_A_LEAD" ? "not a lead" : tier.toLowerCase()}` : null, n ? `${n} promise${n === 1 ? "" : "s"} recorded` : null].filter(Boolean).join(" · "), tone: "ac", icon: "camera" }; }
    case "log_note": return { verb: d.includes("voice") ? "left a voice note about" : "left a note about", tone: "", icon: d.includes("voice") ? "mic" : "note" };
    case "draft": return /blocked/.test(d) ? { verb: "had a draft blocked for", detail: d.replace(/^blocked:\s*/, ""), tone: "warn", icon: "alert" } : { verb: "drafted a message to", detail: d, tone: "", icon: "edit" };
    case "approve": return { verb: "approved the message to", detail: d === "all approvals in" ? undefined : d, tone: "ok", icon: "check" };
    case "send": return { verb: "sent the message to", detail: /dry-run/.test(d) ? "dry run: written to file, nothing left the building" : d, tone: "ok", icon: "send" };
    case "reject": return { verb: "rejected the draft to", detail: d, tone: "warn", icon: "x" };
    case "edit_draft": return { verb: "edited the draft to", detail: "approvals reset", tone: "", icon: "edit" };
    case "draft_expired": return { verb: "let a draft expire for", detail: "not approved within 72 h: cancelled, never sent", tone: "warn", icon: "clock" };
    case "resolve_conflict": { const lead = d.match(/→ (\w+)/)?.[1]; return { verb: "settled who leads", detail: lead ? `${firstName(lead)} leads; one combined message` : d, tone: "ok", icon: "split" }; }
    case "merge_decision": return { verb: d.startsWith("merge") ? "confirmed a duplicate at" : "kept two records apart at", tone: "", icon: "merge" };
    case "update_contact": return { verb: "updated a contact at", detail: d, tone: "", icon: "people" };
    case "update_commitment": return /^done/.test(d) ? { verb: "kept a promise to", detail: d.replace(/^done:\s*/, ""), tone: "ok", icon: "checkCircle" } : /^waived/.test(d) ? { verb: "waived a promise to", detail: d.replace(/^waived:\s*/, ""), tone: "", icon: "x" } : { verb: "updated a promise for", detail: d, tone: "", icon: "calendar" };
    case "snooze": return { verb: "snoozed a promise for", detail: d, tone: "", icon: "clock" };
    case "book_meeting": { const when = d.match(/@ (\S+)/)?.[1]; return { verb: "booked a meeting with", detail: [when ? `${fmtDateTime(when)} IST` : null, /invite to/.test(d) ? "buyer invited" : /withheld/.test(d) ? "buyer invite held (dry run)" : "our calendar only"].filter(Boolean).join(" · "), tone: "ok", icon: "calendar" }; }
    case "reply": return { verb: "logged a reply from", detail: d, tone: "ok", icon: "chat" };
    case "opt_out": return { verb: "recorded an opt-out at", detail: d.split(";")[0], tone: "bad", icon: "pause" };
    case "integrity_violation": return { verb: "blocked an unsafe write", detail: d, tone: "bad", icon: "shield" };
    case "integrity_ok": return { verb: "re-checked the book", detail: d.replace(/^checked after \w+: /, ""), tone: "ok", icon: "shield" };
    default: return { verb: e.action.replace(/_/g, " "), detail: d.slice(0, 140), tone: "", icon: "dots" };
  }
}

export const FILTERS: { id: string; label: string; match: (e: Ledger) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "cards", label: "Cards & notes", match: (e) => ["commit_capture", "log_note", "update_contact", "merge_decision"].includes(e.action) },
  { id: "msgs", label: "Messages", match: (e) => ["draft", "approve", "send", "reject", "edit_draft", "draft_expired", "resolve_conflict"].includes(e.action) },
  { id: "promises", label: "Promises & meetings", match: (e) => ["update_commitment", "snooze", "book_meeting"].includes(e.action) },
  { id: "buyer", label: "Buyer", match: (e) => ["reply", "opt_out"].includes(e.action) },
];
const HIDDEN = new Set(["stage_capture", "capture_time"]);

export default function Timeline({ ids, limit = 200, filters = true, checks: initialChecks = false }: { ids?: Set<string>; limit?: number; filters?: boolean; checks?: boolean }) {
  const { d } = useData();
  const [f, setF] = useState("all");
  const [checks, setChecks] = useState(initialChecks);
  if (!d) return null;
  const { accountOf } = lookups(d);
  const fl = FILTERS.find((x) => x.id === f)!;
  const rows = d.book.ledger
    .filter((e) => !HIDDEN.has(e.action) && (checks || !e.action.startsWith("integrity")) && fl.match(e) && (!ids || ids.has(e.subject) || [...ids].some((id) => e.detail.includes(id))))
    .slice(-limit).reverse();
  return (
    <div className="stack" style={{ gap: 10 }}>
      {filters ? <div className="row wrap"><span className="seg">{FILTERS.map((x) => <button key={x.id} className={f === x.id ? "on" : ""} onClick={() => setF(x.id)}>{x.label}</button>)}</span><label className="muted small row" style={{ marginLeft: "auto", gap: 6 }}><input type="checkbox" checked={checks} onChange={(e) => setChecks(e.target.checked)} />show automatic checks</label></div> : null}
      {rows.length === 0 ? <div className="muted" style={{ padding: "12px 0" }}>Nothing recorded yet.</div> : (
        <div className="timeline">
          {rows.map((e, i) => {
            const x = describe(e);
            const a = ids ? undefined : accountOf(e.subject);
            const day = istDay(e.at);
            const label = day === istDay(new Date().toISOString()) ? "Today" : new Date(`${day}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
            return (
              <Fragment key={`${e.at}-${i}`}>
                {i === 0 || istDay(rows[i - 1]!.at) !== day ? <div className="tl-day">{label}</div> : null}
                <div className="tl">
                  <span className={`tl-ic ${x.tone}`}>{REPS.includes(e.actor) ? <Avatar who={e.actor} /> : <Icon name={x.icon} size={13} />}</span>
                  <div className="tl-line"><b>{REPS.includes(e.actor) ? firstName(e.actor) : e.action.startsWith("integrity") ? "Integrity check" : "System"}</b> {x.verb}{a ? <> <a href={`#/companies/${a.id}`}>{a.name}</a></> : null}{x.detail ? <div className="tl-d">{x.detail}</div> : null}</div>
                  <time className="tl-t" dateTime={e.at} title={fmtDateTime(e.at)}>{fmtTime(e.at)}</time>
                </div>
              </Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}
