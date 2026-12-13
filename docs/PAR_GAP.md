# Fair Desk against the par bar

Source: `reports/Lead capture product teardown.md`. For each job, this file records three things: what the best product does, what Fair Desk does today (with file evidence), and what we will build. "Have" means code that runs today, not a claim.

| # | Job | Par setter → bar | Fair Desk today | Gap to build |
|---|---|---|---|---|
| 1 | Capture | Sansan: owner, date and event stamped at capture. Blinq: notetaker. Swapcard: capture first, qualify later | Telegram and phone photo, voice and text. `capturedAt` comes from EXIF or the stated time; rep from principal (`ingest.ts`) | Stamp **event + channel** on every capture. Rep phone: **offline queue** with a pending count. **Batch "shoebox"** upload of many photos at once. |
| 2 | Extraction / verification | Sansan: AI → human → human. Captello: review queue. iCapture: suggested ≠ verified. Popl: Rescan banner | Two independent reads with field consensus. Masked digits are never guessed. Per-field `status`/`confidence`. `saidByRep` rule for phones | **Per-field provenance** (card / voice / rep / research) plus a **verified flag**. A **needs-review** item in the Inbox for low-confidence or masked fields. A **Rescan** prompt on the rep phone. |
| 3 | Dedupe / merge | HubSpot: scored pairs, per-field pick, "merge and review next". Sansan: card history | Fellegi–Sunter scoring. Hard-key auto-merge. `MergeProposal` with evidence and against. `decide_merge` tool | Inbox **"Same person?"** pair view, side by side, with evidence. **Unmerge** (no vendor offers it; ours stays reversible through the ledger). Card history ordered by exchange date. |
| 4 | Enrichment / research | Clay: threshold. Blinq: never overwrite. Attio: summary is timestamped and read-only | `company_researcher` subagent. GSTIN checksum | **Research facts stored apart** from card facts, with source and fetch time. Drafts may use a research fact only after a rep **confirms** it. |
| 5 | Classification / scoring | Cvent: rating. HubSpot: stages that move on activity. Salesloft: a "because" | Category with evidence. Tier from points with `scoreReasons` | **Lead stage** (New → Attempting → Connected → Qualified / Disqualified) that **moves automatically** on send, reply and booking. |
| 6 | Ownership / conflict | No vendor documents conflicts | Conflict detection; `resolve_conflict`; sends blocked while a conflict is open | Already beyond par. Add **reassign** (bulk) and a "rep away" status for routing. |
| 7 | Drafting / sequences | Salesforce: welcome, nudge, link. Manual by default. Stop on reply | Grounded drafts (`grounding.ts`). Judge. One draft per account | **Next-touch schedule** (day 1/3/7/14) that **stops on a reply**. Requires a **reply log** (`log_reply`). |
| 8 | Approvals | Salesforce: who, which, window, expiry. Zoho: approve, reject, delegate. HubSpot: edit, regenerate | Owner plus Neha by policy, enforced in code. Denial allowed by anyone, but **not recorded** | Explicit **draft states** (`draft → approved → sent`, plus `rejected`, `expired`, `blocked`). **Reject with reason** recorded. **Edit with diff** recorded. **Expiry after 72 h: cancel, never send**. Desk approve and reject over the real eve approval. |
| 9 | Scheduling | Captello: book at capture. HubSpot: booking advances the stage | `find_slots` and `book_meeting` to Google Calendar, buyer time zone | A booking **closes the matching call or visit promise** as evidence and advances the stage. |
| 10 | Promises / reminders | IndiaMART: 15-min multi-channel reminder. Pipedrive: overdue first, "rotten". Linear: snooze lifts on activity | Promise extraction (beyond any vendor). Hourly `promise-watch`: due-soon, overdue escalation, decay 3/7/10 | States **due today / overdue / kept / waived**, where kept needs **evidence**. A **snooze** that lifts on a reply. Waive or keep from the desk. |
| 11 | Integrations / sync | Popl: sync logs. Blinq: failures retained, retried | Sheet sync record (last only) | A **sync log for each integration** (Sheets, Calendar, Telegram): last success, failures, retry. |
| 12 | Reports / ROI | iCapture: attribution by rep. Blinq: cost per lead. EXHIBITOR benchmarks | Post-fair report with cost per card and per lead, coverage, lessons | **Speed-to-lead**: touched within 24 h and within 5 days, against the 22% / 62% benchmarks. **Promises kept by rep**. **Funnel** by stage. |
| 13 | Audit / opt-out | Zuant: consent gates follow-up. HubSpot: merge audit | Append-only ledger. Integrity check after every write. `doNotContact` | **Opt-out suppresses the whole contact across reps and channels**, with consent evidence. Ledger **filter by type and export**. **Diffs** on edits. |
| 14 | Mobile / offline | Pipedrive Focus: overdue, today, upcoming, +. Captello: offline mode | Phone rep view: My Day, recorder, chat | **Today home** (overdue / today / upcoming, one-tap done). **Offline queue**. **Rescan prompt**. **Confirm suggested field**. |

## Desk pages to par

- **Inbox:** splits with counts (Approvals, Needs review, Same person?, Conflicts, Slipped). Keys `1` approve, `2` reject, `3` same person, `H` snooze, `J/K`, `Z` undo. The right-hand preview shows source facts, the diff and an expiry countdown.
- **Pipeline:** one view with a table/board toggle (`B`). Stage column. Saved views ("My hot buyers", "Untouched > 48 h", "Export", "Competitors"). Bulk bar (assign, re-categorise).
- **Account record:** full page. The header holds the name, category chip, owner, stage bar and actions. The left panel holds fields marked verified, suggested or research. Tabs: Overview, Activity (filterable), Cards (history), Promises, Messages, Research.
- **Promises:** overdue / today / upcoming, a calendar strip, rotten flag, and keep / waive / snooze.
- **Audit:** type filters, system events collapsed, CSV export, diffs.
- **Report:** speed-to-lead against benchmarks, kept by rep, funnel, cost per card and per lead.
- **Integrations:** a sync log for each integration.
- **Cmd+K:** go-to, open account, and actions (approve next, sync sheet, new capture).

## Deliberately not built

| Feature | Why not |
|---|---|
| Human transcription service (Sansan, Captello) | Our two-read consensus with "ask the rep" replaces it. |
| WhatsApp Business API sends | Needs paid templates and opt-in. Reps send `wa.me` from their own phone, as Indian SMB sellers do. |
| Learned scoring | Cold start: 300 cards is below Zia's minimum of 200 per class. |
| Badge scanning | The fair gave out no badges. |

## Status after the rebuild (13 Dec 2026)

| # | Built | Where | Proof |
|---|---|---|---|
| 1 | Capture: the channel is recorded and the event is implicit (one fair). The rep phone has an **offline queue** with a pending count, a **batch** upload of many photos, and photos shrunk to 1600 px | `web/src/views/Rep.tsx` | manual check in the browser |
| 2 | **Per-value provenance**: card (verified only when both reads agree), voice, or typed by the rep. Shown on the account page | `ingest.ts`, `update_contact.ts`, `Account.tsx` | `npm test` |
| 3 | **"Same person?"** side-by-side review in the Inbox, with agreeing and conflicting rows marked | `Inbox.tsx` | manual check |
| 5 | **Lead stage derived from events**, each stage with its "because" | `lifecycle.ts` `leadStage` | `tests/lifecycle.test.ts`, eval `cases/reply` |
| 7/8 | Draft states, **reject with a reason**, **edit with before/after**, **72 h expiry that cancels and never sends**, `fulfils` closing promises on send | `lifecycle.ts`, `send_followup.ts`, `draft_followup.ts`, `promise-watch.ts`, desk `/api/action` | unit tests |
| 9 | A booking **keeps the promise** it satisfies | `book_meeting.ts` | unit test `keepByMeeting` |
| 10 | Promise states (overdue / today / upcoming / undated / snoozed / kept / waived); **snooze lifts on a reply**; reminders skip snoozed promises | `lifecycle.ts`, `commitments.ts`, `Promises.tsx` | unit tests |
| 11 | **Integrations log** (Sheets, Calendar, Telegram, sends), failures included | `syncLog`, `Audit.tsx` | unit test |
| 12 | **Speed to lead** against the EXHIBITOR benchmark, funnel by stage, promises per rep | `lifecycle.ts`, `report.ts`, `Report.tsx` | unit test |
| 13 | **Opt-out** checked against the buyer's quoted words, suppressing the buyer across reps and withdrawing open drafts; integrity flags any later send | `log_reply.ts`, `integrity.ts` | eval `cases/reply` 8/8 |
| 14 | Rep **Today** home (overdue, today, to approve, not contacted), with one-tap Done that asks for the evidence | `Rep.tsx` | manual check |
| Desk | Inbox splits and keys, account **page** with a URL, Pipeline saved views, `B` toggle and CSV export, Promises focus bar, Audit CSV, `Z` undo, `G`-chord navigation | `web/src` | manual check |

**Still not built**
- Research facts are not yet stored as separate, confirmable records. The `research` field exists, but the subagent's findings live only in the conversation.
- Batch merge and unmerge buttons on the desk: merges still go through the agent (`decide_merge`).
- Bulk reassign: ownership changes only through `resolve_conflict`.
