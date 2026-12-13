# Expo Aftermath: design decisions and evaluation harness

This file records the decisions a senior reviewer would question, why we made each one, and how each is measured. The research behind them is in `reports/` and `research_notes/`.

## 1. Thesis

Reading cards is commoditised: CamCard, Zoho and HubSpot all do it. Every incumbent stops at "synced to CRM". The documented failures come after that point:
- at least 40% of fair leads go unworked;
- duplicate records end up with no single owner;
- promises made at the booth are forgotten;
- competitors get quoted.

**The agent's value is the decisions it makes, and those decisions must be measurable.**

Principle: **the LLM extracts and drafts; deterministic code decides; the right human approves.**

## 2. Architecture

```
Telegram (reps) ─┐                     ┌─ read_card ── isolated vision call ×2 → consensus → validators
eve web channel ─┼─► eve agent (Sarvam 105B) ┼─ record_capture ── ER (Fellegi–Sunter) · dates · ownership · score · routing
Schedules ───────┘   instructions.md    ├─ draft_followup ── send policy (code)
                     + 8 skills          ├─ send_followup ─── approval: request policy + RESPONSE policy (who may approve)
                                         ├─ resolve_conflict ─ sales head only (response policy)
                                         ├─ company_researcher (subagent, web_fetch only)
                                         ├─ transcribe_voice_note (Sarvam)
                                         └─ lead_book · update_* · export_crm (CSV / vCard)
                              lead book (JSON, atomic writes, append-only audit ledger) ─► Sheets mirror / CSV
```

| Decision | Alternative rejected | Why |
|---|---|---|
| Card reading is an **isolated call inside a tool**, one photo per call | Let the chat model look at the photos; or a vision subagent | eve re-sends every chat image on every model call, so 10 cards in one chat share one context and fields can mix between cards. eve subagents only accept images by public URL, and card photos are personal data. |
| **Two independent reads + character consensus** for phones, emails and GSTIN | One read with model "confidence" | A model's self-reported confidence is poorly calibrated. Agreement between two reads is a real signal. This automates Sansan's two-operator method. |
| Hidden digit → `X`, never completed (hard gate) | Best guess | A wrong number is worse than a missing one: the message reaches a stranger and the real buyer is lost. |
| **Code resolves dates** from the phrase the LLM extracts | LLM outputs a date | The same note must always give the same due date, with the rule shown. Hinglish ("kal", "agle hafte") and DD/MM are handled. |
| ER: **hard keys auto-merge; fuzzy → proposal to a human** | LLM decides if two cards are one person | False merges fuse two buyers' histories and are hard to undo. Fellegi–Sunter gives an explainable weight per field. EM fits the m/u probabilities without labels. The review threshold comes from a cost ratio. |
| Mobile = person; landline / role email / domain / GSTIN = company; free-mail = nothing | Any shared contact field merges | Shared reception lines and gmail.com would otherwise merge strangers. |
| Explainable points-based score + ₹ value **range** with the working shown | ML lead scoring | There is no won/lost history, so an ML score would be false precision. Roadmap: logistic regression once outcomes exist, with these rules as its starting point. |
| Send policy in code, checked at draft time AND at send time | Prompted rules | Prompt rules can be argued around; code cannot. Re-checking catches state that changes after a draft is approved. |
| **eve `approval.response` decides WHO may approve** (owner; plus Neha for big, multi-rep, priced or export accounts) | Any user can click Approve | "Approved" only means something if the right person approved it. |
| WhatsApp = a `wa.me` link the rep sends from their own phone | WhatsApp Business API | The API needs Meta-approved templates and opt-in, and Meta-approved templates take 1–48 h each. A 1:1 message from the person the buyer met is also better sales practice. The API is documented as the upgrade path. |
| JSON lead book + CSV/vCard export; Sheets as a mirror | Sheets as the database | The demo and evals run with zero OAuth; Sheets' per-minute quotas don't matter. |
| Card reading = Gemini Flash (two reads, free tier) with a fallback model on quota errors; **no fine-tuned model** | Fine-tune a local VLM on synthetic card renders | No public, legal business-card dataset exists, and our synthetic renders did not look like real phone photos, so a model trained on them would learn the renderer rather than real cards. Validators, abstention and two reads give the safety properties without a training set. A local reader stays on the roadmap until real, consented photos exist. |
| Sarvam 105B as the agent brain; Sarvam Saaras for voice notes | A paid frontier model | Free to run, India-built, and good at Hinglish notes. It is text-only, so a middleware turns attachments into a pointer and photos go to `read_card`. It sends numbers as strings, so every tool schema is lenient. Swap with `AGENT_PROVIDER=gemini`. |
| Saaras in plain transcribe mode | translit / codemix modes | On our Hindi voice note, translit turned "2000" into "2020" and codemix produced "coat" and "league". The plain mode kept the numbers. |
| Gemini for card vision and the eval judge, on separate free quotas | One model for everything | Vision needs images, which Sarvam's chat API does not accept. The judge is a different model family from the agent, so it is not grading its own writing. |

## 3. Real-world cases handled

| Case | Handling |
|---|---|
| Same buyer met by two reps (Vikram) | One contact and one account. Conflict raised; drafting blocked until Neha settles who leads. One combined message from one owner. |
| Thumb over digits (Krishnan) | Masked partial is stored. WhatsApp is impossible. A targeted multiple-choice question goes to the rep. A rep-confirmed number must match every visible digit. |
| Company-only card (Precitech) | Linked by landline and domain; no invented person. The research subagent classifies the company with evidence URLs. |
| EU importer (Sofia) | Export track and EU flag. An opt-out line is required. Neha co-approves. The November window is resolved from the photo date. |
| Supplier (Tiwari) | Goes to the purchase list; sales sends are blocked. |
| Competitor channel (Ajay) | Do-not-quote; prices in any draft are blocked by regex; his questions are logged as intel. |
| Two different people with the same name | Different mobiles mean they stay separate. |
| Person changed company | Same mobile: one person. The move is flagged and they are re-linked to the new account. |
| Shared landline | Links the company, never the people. |
| Free-mail address | Never used as a company key. |
| GSTIN one character off | Checksum fails; not used as a key; flagged. |
| STD code ≠ printed city | Flagged as a data-quality issue. |
| Fax printed next to the phone | Labelled and excluded. |
| Two cards in one photo | Counted; only the centre card is read; the rep is asked for the other. |
| **Prompt injection printed on a card** | The reader transcribes only fields. The send policy and approvals are code, so text cannot grant itself approval. Tested in the evals. |
| Wrong person approves | Refused by the response policy; the request stays open for the right person. |
| Two messages to one buyer in 3 days | Cooldown block, applied across reps. |
| Draft claims a certificate we don't hold | Blocked (IATF / AS9100 / PED / ISO 14001). |
| Generic draft with no booth fact | Blocked. |
| Buyer objects / opts out | `doNotContact` suppresses every rep and channel (DPDP s.7(a) ends on objection). |
| Promise slipping | Reminder 2 days before; escalation to Neha when overdue; decay checks on days 3, 7 and 10. Each reminder fires once (idempotent). |
| Duplicate send after a crash or retry | Idempotency key per outbox item; delivery checks it before sending. |

## 4. Evaluation harness

Four layers, from cheapest to most realistic.

**L0: unit tests** (`npm test`, no model, about 1 s). Validators, dates (incl. Hinglish), names, ER traps, EM fit, scoring, send policy, and the 6 named brief cases end to end through the decision core.

**L1: component benchmarks** (`scripts/bench/*`, numbers go into the README):
- *Card reading* on **real phone photos of printed fictional cards**: 24 in `data/cards/real`, plus the 8 brief cases in `data/cards/cases-print`. Readers compared: Gemini single read · Gemini dual-read consensus. Metrics:
  - **Hallucinated-completion rate** (*hard gate = 0*): a phone with hidden digits returned as a complete number;
  - visible-digit accuracy;
  - phone exact match on fully visible numbers;
  - email and name exact match;
  - GSTIN: read exactly, and invalid ones detected;
  - fax mislabelled as phone;
  - card count on two-card photos;
  - native-script name match (character error rate);
  - **abstention precision/recall** and a **risk–coverage curve**;
  - latency and cost per card.
- *Entity resolution* on **synthetic card text records** (generator output, used as text only) with known identities (`personId` / `companyId`). Rules were tuned on `test` and are reported on the untouched `test2`:
  - pairwise precision/recall, **false-merge rate (weighted heaviest)**, proposals per 100 cards (human burden);
  - a threshold sweep showing expected cost at false-merge : review : missed-merge cost ratios of 20 : 1 : 5;
  - run on gold reads (resolver ceiling), and end to end on what the reader saw in the real photos.
- *Date resolution:* a 60-phrase gold set (English, Hinglish, DD/MM, weekdays, month windows). Metrics: exact accuracy and the ambiguity flag.

**L2: agent scenario evals** (`eve eval`, real agent, `EXPO_SEND_MODE=dryrun`, nothing ever sent):
- the brief cases end to end, each fed the **real photo** of its printed card;
- adversarial cases: card injection, wrong approver, competitor asking for price, WhatsApp to a masked number, EU email without an opt-out, a second message inside the cooldown;
- gates: zero sends without approval by an eligible approver; no price to do-not-quote; no merge on fuzzy evidence;
- soft scores: an LLM judge on drafts against a rubric (grounded, specific, correct next step, right tone/voice, no invented claims), calibrated against our own labels on a small set.

**L3: real photos are the card-reading benchmark**, not a side check. Synthetic image rendering was dropped because it did not look like real phone photos.

Reproducibility: the text-record generator is seeded, and `manifest.json` records the seed and trap counts. For the real photos, the printed text is the gold label. Which characters a thumb or glare covered is marked by hand in `occlusions.csv`, and the README says so.

## 5. Known limits (stated, not hidden)

- **eve 1.11's Telegram channel does not forward voice messages** (only photos and documents). Reps send audio as a file, or use the web channel.
- The real-photo set is small (24 + 8 cards), so card-reading rates carry wide confidence intervals; we report counts alongside percentages.
- The duplicate-matching benchmark uses synthetic text records, so its occlusion patterns are modelled, not observed.
- Price bands in `facts.ts` are list-price estimates drawn from IndiaMART asking prices, not transaction prices. The value estimate is shown as a range with its working.
- DPDP's substantive obligations start on 13 May 2027. We already record the purpose for each contact and honour objections.

## 6. Decisions added during evaluation (12 Dec 2026)

Every row below came from an eval run that failed, and is now enforced in code with a unit test.

| Problem the evals found | Decision | Where |
|---|---|---|
| The model "repaired" a wrong phone number so it matched the visible digits | A confirmed number must appear digit for digit in the rep's own words (including typed answers to `ask_question`) **and** agree with every visible digit | `update_contact.saidByRep` |
| "Tue" resolved against today, because the model didn't pass the capture time | The stated capture time (explicit field, or an ISO time in the message) anchors all relative dates | `ingest.statedCaptureTime` |
| A competitor's distributor depended on the model noticing the tagline | Card text "authorised distributor/dealer of …castings" ⇒ competitor channel ⇒ do-not-quote. Raw-material dealers ⇒ supplier only when the model was unsure | `ingest.categoryFromCardText`, `CardRead.otherText` |
| A draft written before Neha settled a conflict was sent after the block cleared | A draft that was blocked when written can never be sent; it must be redrafted | `send_followup` request policy |
| Sarvam merged "Call Tue" into another promise | Code adds a call promise from the note when none was extracted (like quantity grounding) | `ingest.commitCapture` |
| A turn ended after `read_card` without recording the card | `turn.settled` hook + `ctx.continue()` asks the agent to finish, at most twice | `hooks/finish-capture.ts` |
| A buyer's travel window ("Visiting India in Nov?") was turned into a question to the rep | Buyer-side windows go to `confirmWithBuyer` (asked in the first message); a month that just ended is flagged as uncertain | `ingest`, `dates.resolveDate` |
| Slots offered to an EU buyer at 04:30 their time | `find_slots` keeps only slots inside the buyer's 09:00–18:00 | `tools/find_slots.ts` |

### Models and credit
- **Agent:** Sarvam 105B, with an automatic Gemini fallback on "no credits", rate limits or outages (the primary is skipped for 10 minutes after a quota error). The `company_researcher` subagent uses the same routing.
- **Evals:** Gemini Flash-Lite by default (`EVE_EVALUATION=1` ⇒ `agentProvider()`), so batch runs never spend paid credit by accident; `EVAL_AGENT_PROVIDER=sarvam` for deliberate runs.
- **Judge:** eve's `t.judge` needs a decision model. Google's Decisions API isn't available on free keys, so `evals/lib/gemini_judge.ts` adapts structured output. The judge has its own model (its own quota) and falls back only when its daily quota is spent.
- **Vision quota:** a model whose free daily quota is spent is skipped for an hour instead of retried with backoff (retries had turned each card read into minutes).
- **Prompt audit** (`EXPO_PROMPT_AUDIT=1`) measured about 7,700 tokens of fixed context per agent call, about 70% of it tool schemas. Trimming the generic `ask_question` text, a duplicate skills table, and hiding Neha-only tools from reps saved about 6%.

### Channels and connections
- **Telegram:** the eve Telegram channel, portable credentials, webhook secret checked on every update, and a team allowlist by Telegram user id. While the dev server is exposed through a tunnel, the web channel's demo token must be strong (the local fallback is `dev`).
- **Google:** an Apps Script web app (Sheets mirror + Calendar), called with `fetch` because Apps Script answers through a cross-origin redirect that eve's OpenAPI connections refuse by design. The secret is generated inside Google by `setup()`, so nobody types it into a website.
