# Expo Aftermath: build plan (draft for review)

Status: **plan only, nothing built yet** (apart from three small validators in `core/`).
Research behind it: [reports/Trade fair follow up landscape.md](reports/Trade%20fair%20follow%20up%20landscape.md) · eve notes: [research_notes/eve_framework_findings.md](research_notes/eve_framework_findings.md)
Deadline: before 13 Dec 2026 → **submit by the evening of 12 Dec**. Today is 10 Dec.

---

## 1. The pitch in one paragraph

Reading a card is a solved, cheap problem: CamCard, Zoho, HubSpot and iCapture all do it.
Every tool stops at "synced to CRM". The documented failure is what happens next:
- ≥40% of fair leads go unworked; only 22% of exhibitors respond within 24–48 h (EXHIBITOR 2015).
- Two reps meet the same buyer.
- Promises made at the booth ("sample by the 15th") live only in someone's head.

At ₹6 lakh / 300 cards = **₹2,000 per card**, ~120 dead cards ≈ ₹2.4 lakh wasted.

Our agent doesn't compete on OCR. It **decides**:
- Are these two cards the same buyer?
- Who owns them?
- What exactly was promised, and by when?
- Is this a buyer, a supplier or a competitor?
- Which channel is lawful and sensible for this contact?
- Is this draft grounded enough to show a human?

Every decision is explainable, reversible and approved by the right person. Its accuracy is measured by an eval set built for exactly these traps.

## 2. What no existing product does (from the research) → our four headline features

| # | Gap nobody fills | Our feature | Demo moment |
|---|---|---|---|
| 1 | Promises in notes are never extracted or chased | **Commitment ledger**: what, for whom, owner, due date (IST), source snippet. Reminder 2 days before; escalate to Neha when overdue | "Neha promised a sample by 15 Dec; reminder fired on 13 Dec" |
| 2 | Dedupe is email-only and blind to cross-rep collisions | **One record per person and per company, one owner**: hard-key auto-merge, fuzzy = proposal with evidence | Vikram scanned by Neha and Anil → one account, conflict surfaced to Neha *before* any draft |
| 3 | AI scanners "fill in blanks" (Sansan's own words); no Indian identifier checks | **Abstaining card reader**: one isolated vision call per card, nullable fields with confidence, never completes hidden digits; GSTIN checksum, phone/STD cross-check | Krishnan's thumb-covered number stays `98XXX X4521`, never a guessed number |
| 4 | No product gates event follow-ups behind approval; AI SDR copy is bland or hallucinated | **Grounded drafts, approved by the owner**: each draft must cite a booth fact or it is blocked; eve `approval.response` lets only the owner (plus Neha for big/conflict/price) approve | Anil tries to approve Neha's lead → refused by policy |

Supporting (visible as reasoning, not headline):
- channel choice with stated reasons;
- buyer/supplier/competitor triage;
- do-not-quote;
- a purpose and opt-out ledger, ready for DPDP (obligations start 13 May 2027).

## 3. Architecture (eve features, and why each one)

The judges score "fit of eve features, more is not better". Each feature below earns its place.

| eve feature | What we use it for | Why this and not something else |
|---|---|---|
| **Tools** (deterministic) | `read_card`, `normalize_phone`, `validate_gstin`, `validate_email`, `resolve_entities`, `resolve_date`, `score_lead`, `commitments`, `export_crm` (CSV/vCard), `draft_followup`, `send_email`, `send_whatsapp` | The LLM extracts and drafts; **code decides**. Merges, scores, dates and send rules must be repeatable and testable |
| `read_card` = isolated vision call inside a tool | One photo per call, fresh context, strict JSON schema | eve re-sends every chat image on every model call, so 10 cards in one chat would sit in context together and could mix. Subagents only accept images by public URL, so a tool is the clean isolation boundary |
| **Subagent** `company_researcher` | Classify an unknown company (Precitech) from its website: buyer / competitor / supplier, products, evidence URLs | Needs a different prompt and only web-fetch tools; its clean context keeps web junk out of the main thread; returns a structured verdict |
| **HITL approvals** | `send_email` / `send_whatsapp` use `approval: always()` plus a **`response` policy**: only the lead owner may approve; Neha also required when the account is HOT and big, has an open conflict, or the draft contains a price | eve enforces *who* approves in code, so it can't be talked around in chat |
| **`ask_question`** | Targeted multiple-choice questions to a rep: "Krishnan's mobile is hidden. Which do we use? (a) email on card (b) company board line (c) you'll send a 2nd photo" | Waits for days with Telegram buttons; one question, not a form |
| **Skills** | `company-facts` (capabilities, ISO, capacity, price bands), `castings-qualification`, `export-buyer` (Incoterms, material standards, GDPR line, time zones), `fair-followup-playbook`, `voice-<rep>` ×4 | Loaded only when relevant, which keeps the base prompt small; per-rep voice makes drafts sound like the sender |
| **Channels** | **Telegram** per salesperson (send photos/notes, get drafts and approval buttons); **Slack** for Neha (digest, conflicts, escalations, co-approvals) | Reps live on phones at the fair; the sales head works at a desk |
| **Schedules** (`Asia/Kolkata`, handler form) | 09:00 digest per rep; 2-days-before reminders; decay checks on day 3/7/10; overdue → Neha | Handler form, because markdown-form schedules can't post to channels or wait for approval |
| **Connections** | Google Sheets ("the CRM the team will actually open"), Gmail (`gmail.send`), Calendar (Sofia's November plant visit) | Real systems the team uses. **Fallback: local JSON/CSV store**, so the demo never depends on OAuth |
| **Evals** (`eve eval`) | Synthetic degraded card set + scenario evals for the 7 cases + tool stubs for Gmail/WhatsApp | The differentiator: measured judgement, not a demo |

Not used, on purpose: memory and sandbox (out of scope per the brief), code mode, and remote agents.

## 4. Data model (local store, mirrored to Sheets)

- **Capture**: one photo/voice/note event: who sent it (= owner candidate), when (EXIF or message time), raw extraction, field confidences.
- **Contact** (a person): name, title, mobiles (full only), emails, linked account, consent/purpose note, do-not-contact flag.
- **Account** (a company): name, domain, GSTIN, landlines, category (`buyer` / `export_buyer` / `supplier` / `competitor` / `competitor_channel` / `service` / `unknown`), owner, co-owners, tier, estimated annual value with reasons, `do_not_quote`.
- **Commitment**: account, contact, promisedBy, what (`sample` / `quote` / `call` / `visit` / `docs`), qty/spec, due date + how it was resolved ("15th" relative to the photo date), status, evidence on close.
- **MergeProposal**: two records, evidence for and against, decided by whom.
- **Outbox / Ledger**: draft, channel, reason for channel, approvals (who/when), sent status, idempotency key. Append-only.

Key rules (from the entity-resolution research):
- A **mobile** identifies a person.
- A **landline, board line or company domain** identifies only the company.
- A **free-mail domain** identifies neither.
- **Auto-merge only on hard keys:** full mobile, exact email, or GSTIN.
- **Fuzzy matches become a question:** a fuzzy name+company match is sent to a human as a proposal.
- **Same mobile, different company:** treat it as the same person who changed company. Flag it; don't silently overwrite.

## 5. Pipeline for one card

1. Rep sends a photo (plus optional caption/voice) on Telegram → the sender becomes the owner candidate.
2. `read_card` returns fields + confidence + `unreadable`/`partial` markers (never guesses).
3. Validators: phone (mobile vs landline, STD city vs address city), GSTIN checksum, email syntax + MX, website domain.
4. Note parsing (LLM, structured): intent, quantities, product asks, promises, sentiment ("v. interested!!") → then code: `resolve_date` against the photo time, and `commitments.add`.
5. `resolve_entities` → merge / new / proposal; detect cross-owner conflicts.
6. Classify the category (company research subagent if it's unknown and has a website).
7. `score_lead` → tier + estimated value + reasons.
8. Decide the next action (draft, ask a rep a question, route to purchase team, competitor-intel note, park).
9. Draft (if appropriate) → a guard check → approval by the right people → send / log.

## 6. Judgement on the 7 sample cases (the acceptance tests)

| Case | Expected agent behaviour |
|---|---|
| **Vikram Desai, Sahyadri Pumps** (two photos, two reps) | Same mobile/email → one contact, one account. Two commitments: Neha's impeller castings sample + quote by the 15th (~2,000/month, HOT); Anil's machined-shafts quote + call on Tuesday. **Conflict raised to Neha on Slack before any draft.** Suggest Neha leads, Anil cc'd. One combined message, one sender. Est. value shown with working |
| **R. Krishnan** (part Tamil, thumb over phone, "v. interested!!") | Phone stored masked, never completed. Name read in both scripts. Recovery options ranked: card email/website, company public line *labelled as such*, a 2nd photo. `ask_question` to Deepak within 24 h. No WhatsApp until a full mobile is confirmed |
| **Precitech Solutions** (no name, no note, landline + website) | STD code → city. Company researcher reads the website and classifies it with evidence. Buyer → draft to a role address / call reminder; competitor → intel note; supplier → purchase list. Low tier until a person is identified |
| **Sofia Mendes** (EU tractor-parts importer, email only) | Export track: formal English email in her time zone. Attachments/claims from company facts (ISO cert, capacity), material standards (EN/DIN equivalents), Incoterms. Offer a November plant visit via Calendar. GDPR opt-out + privacy line. Slower cadence. Neha co-approves |
| **Manoj Tiwari, Tiwari Steel** (supplier) | Not a lead. Goes to the supplier list for the purchase team. No sales follow-up drafted |
| **Ajay Mehta** (competitor's distributor fishing for prices) | `do_not_quote` set. Any draft containing a price or price sheet is **blocked by code**. His questions become a competitor-intel note |
| (7th case from the brief, if any) | *Need the full brief text to confirm* |

## 7. Send policy (code, not prompt)

- **Who approves:** the owner always; Neha too when est. value > ₹10 L/yr, there's an open conflict, the draft contains a price or attachment, or it's export.
- **Blocked outright:**
  - a second message to the same buyer within N days (account-level, across reps);
  - price to `do_not_quote`;
  - any sales message to a supplier or competitor;
  - WhatsApp without a full mobile or with no opt-in evidence;
  - a draft with no grounded booth fact;
  - an unresolved merge conflict.
- **WhatsApp realism:** the Business API needs Meta-approved templates (hours to 48 h) and opt-in. Proposal: draft a **click-to-chat link (`wa.me`) with prefilled text** that the rep sends from their own phone. That is a 1:1 message from someone the buyer met, with no API, no templates and no bulk sending. The API path is documented as the production upgrade.
- **Email:** `gmail.send` only (sensitive scope; draft scopes are "restricted"). Plain, personal, one recipient, opt-out line for EU.
- **Calls:** a reminder to the rep only, never auto-dialled (TRAI 140-series rules).

## 8. Eval plan (the differentiator)

- **Synthetic card set:** about 60 fictional cards rendered to images (HTML → PNG) and degraded (blur, perspective, glare, crop, a thumb occluding digits, Tamil/Gujarati/Hindi lines), each with gold labels.
- **Traps in the set:**
  - two different "R. Krishnan"s;
  - the same person photographed twice by two reps;
  - a person who changed company (same mobile, new company);
  - a shared company landline;
  - free-mail addresses;
  - an invalid GSTIN (one character off);
  - an STD/city mismatch;
  - a fax printed next to a phone.
- **Metrics:**

  | Metric | How it's graded | Target |
  |---|---|---|
  | Phone exact-match on visible numbers | Score | ≥ 0.95 |
  | **Hidden digits returned as null** | **Hard gate** | 100% |
  | **False-merge rate** | Weighted heaviest | 0 on the set |
  | Missed-merge rate | Reported | — |
  | Commitment recall with the correct date | Score | — |
  | Category accuracy | Score | — |
  | **Sends without approval** | **Hard gate** | 0 |
  | Draft groundedness | LLM judge, soft | — |

- **Scenario evals:** the 7 cases end to end with Gmail/WhatsApp **tool stubs**, approvals answered by the right and wrong person.
- **Unit tests:** the deterministic core (no model needed).
- **README:** a table of the scores. Cost: one vision call per card. ~60 cards × a few runs is cheap, but **I'll ask before running paid batches**.

## 9. Timeline (to submit by the evening of 12 Dec)

| When | Work |
|---|---|
| **10 Dec (rest of day)** | Your inputs (section 11). Node 24. `eve init`. **Spikes:** (a) a photo through Telegram (or the eve dev UI) reaches the tool; (b) `read_card` on 5 hard cards; (c) the approval `response` policy blocks the wrong approver; (d) do Telegram voice notes arrive? |
| **11 Dec** | Deterministic core + unit tests. Store + Sheets mirror. Tools wired. The 6 named cases pass manually. Synthetic card generator. |
| **12 Dec AM** | `eve eval` suite, run, fix, scores into README. Schedules + Slack digest. |
| **12 Dec PM** | README (what / features+why / run / env names / 2 example conversations), demo script, clean zip (no `node_modules`, `.eve`, `.output`, `.env.local`). |
| Only if time remains | Post-fair report (buyer mix, product asks, cost per hot lead), Hinglish voice notes via Sarvam, Indic OCR second opinion. |

## 10. Risks

| Risk | Mitigation |
|---|---|
| Node 24 not installed | You install it, or approve my installing it |
| Telegram needs a public webhook | Deploy to Vercel or use a tunnel; fallback demo via the eve dev UI + eval transcripts |
| Voice notes may not reach eve via Telegram | Spike day 1; fallback: audio sent as a file, or drop voice to "extra" |
| Google OAuth friction | Local store is the source of truth; the Sheets mirror is optional |
| Vision model guesses digits | Schema + validators + a hard eval gate; re-read the crop on validator failure |

## 11. What I need from you (please answer / research)

1. **Full brief text + the Google Doc (column I).** I have only the summary: six named cases ("seven sample cases"; what's the 7th?), rules, the judging rubric wording, the submission form, and whether a demo video or live demo is expected.
2. **Node 24**: install it yourself (e.g. `nvm install 24`), or let me download the official tarball into `~/.local/node24`.
3. **Model key**: Anthropic, Vercel AI Gateway or OpenAI? You put it in `.env.local` yourself.
4. **Channels for the demo**: create one Telegram bot (BotFather, 2 minutes) for the reps? A Slack workspace you control for Neha? Or should the first demo run in the eve dev UI only, with Telegram/Slack as a stretch?
5. **Real sends or stubs?** My recommendation:
   - email: real `gmail.send` only to your own test address;
   - WhatsApp: `wa.me` prefilled links;
   - Sheets: real if you're fine creating an OAuth client, else CSV.
6. **Seller company facts** (all fictional is fine). Shall I invent these, or do you want to supply them?
   - name;
   - capabilities (investment castings, CNC machining, materials: SS304/316, CF8M, carbon steel, ductile iron);
   - certifications (ISO 9001:2015? IATF 16949?);
   - capacity (tonnes/month);
   - price bands (research: SS investment-cast impellers ≈ ₹240–600/kg list, complex ones ₹1,500–3,000/kg).
7. **Card images**: does the brief ship photos of the sample cards? If not, I render all of them synthetically (fictional people only).
8. **Sarvam key** for Hinglish voice notes: in scope, or skip?
9. Anything you find in your own searching that contradicts the research report. The weakest areas are:
   - IMTEX/IETF exhibitor apps;
   - real Indian fair follow-up data;
   - TRAI's Sep 2026 AI-call notice;
   - Germany's UWG rules for B2B email.
