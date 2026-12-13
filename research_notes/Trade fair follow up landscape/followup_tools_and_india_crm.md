# Post-event follow-up automation, AI SDR tools, and Indian B2B lead and WhatsApp CRM tools: how they work

Research date: 10 Dec 2026. Scope: what happens after trade-fair leads are captured (enrichment, qualification, owner routing, drafting and sending, approvals, reminders, escalation). About 17 search and fetch calls. Most third-party sources are vendor or affiliate blogs, so vendor claims are flagged. Items I could not verify from a source are listed under Gaps, not presented as findings.

## Comparison table (mechanism level)

| Tool | Lead entry | Qualification / scoring | Owner routing | Message generation | Human approval before send | Channels | Main weakness found |
|---|---|---|---|---|---|---|---|
| Clay (+ Claygent) | Tables/CSV/CRM sync | User-built columns; AI research agent | Not a router (community DIY round robin) | LLM columns | N/A (pushes to sequencer) | None native | Credit burn, complexity |
| HubSpot Sales Hub + Breeze Prospecting Agent | Forms/scanners trigger workflows; "Plays" | Buying-signal triggers | HubSpot assignment rules / round robin | LLM drafts per Play | Configurable: require rep approval OR auto-send | Email | Booth notes entered by hand; credit-metered |
| Salesloft / Outreach | CRM sync | Intent signals | Ownership mapped to Salesforce field | Templates + AI assist | Rep runs cadence steps | Email, phone, LinkedIn | Cost, admin overhead |
| Apollo.io | Database + CSV | Data filters | CRM territory sync | Sequences + AI | Rep-driven | Email, dialer | Thin coverage of niche manufacturing; needs domain warm-up |
| 11x (Alice) | Lead lists | Basic research | N/A | Autonomous LLM | Per segment: review all / named approver / autopilot | Email (+LinkedIn) | Weak on technical specs; mixed results |
| Artisan (Ava) | Built-in DB + lists | AI | N/A | Autonomous LLM | Copilot (approve) vs Autopilot; default autonomous | Email, LinkedIn | Early hallucinations, "bland" copy, churn |
| AiSDR | Lists, inbound | AI | N/A | LLM | Disputed: sample/first-campaign approval only | Email, LinkedIn | Not per-message approval (per one source) |
| YTTAI "Follow-Up Specialist" (event-specific) | Badge scans, voice transcripts, business cards | AI research | Not stated | LLM drafts in a daily queue | Quotes/RFQs/engineering items held for human review | Email drafts, CRM log | Self-described; needs knowledge-base setup |
| IndiaMART Lead Manager (LMS) | IndiaMART enquiries/buy leads, all platforms | 7 manual labels | None native (sub-users; 3rd-party CRMs) | Instant reply, saved replies, quotation builder | Manual (rep sends) | In-platform, email, SMS, app | Lead quality and lead-sharing complaints |
| Privyr | IndiaMART/FB/forms | Manual | Round robin, weighted, availability, reassign on inaction | WhatsApp auto-responder templates | Auto-responder sends unattended | WhatsApp, SMS, email | Built for B2C speed |
| TeleCRM | Integrations | Manual / rules | Round robin, location, workload, performance, hours | Templates | Rep | WhatsApp, calls (auto-dialer, recording) | — |
| LeadSquared | Many sources | Rules-based scoring | Location/product/source/language/capacity | Templates, autoresponders | Rep | WhatsApp, email, SMS, calls | Heavy for <15 reps |
| Kylas | Integrations | Rules | Round robin (Elevate tier) | Templates | Rep | WhatsApp (paid) | — |
| Zoho CRM / Bigin | WhatsApp inbound auto-creates leads (3rd party) | Zia score (per vendor) | Assignment rules | Templates | Rep / workflow | WhatsApp, email | WhatsApp needs Meta verification |
| WATI / AiSensy / Interakt / Gallabox | WhatsApp API inbound | — | Inbox routing | Meta-approved templates | Template approval by Meta, not by a person | WhatsApp | Meta rate limits and per-user marketing caps |

---

## Q1. How leads enter, how they are qualified, how owners are assigned, and how two reps on one account are handled

### Takeaway
Enterprise tools put account ownership first (route to the existing owner, then round robin for unowned leads). Indian SME CRMs mostly offer round robin or weighted distribution with reassignment on inaction. Scoring is overwhelmingly rules-based or "signal"-based. No tool I found treats "two reps met the same company at one booth" as a first-class conflict. IndiaMART's own Lead Manager has labels but no native auto-routing. Third-party CRMs handle routing for IndiaMART leads.

### Cited Findings
- Event-capture tools (iCapture) scan badges from any event app and read business cards via OCR with custom qualification questions, then map into CRMs. They are capture-only and need a second tool for outreach — [YTTAI roundup, Oct 2026 (vendor-authored)](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)
- HubSpot Sales Hub: scanned leads trigger workflows, but booth notes are entered by hand or through third-party scanners, and technical personalisation is manual — [YTTAI roundup](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)
- HubSpot Breeze Prospecting Agent: a "Play" defines target companies, which contacts to find, and how to reach them. When a buying signal fires, the agent researches the account, finds contacts, and drafts outreach — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent); [HubSpot product page](https://www.hubspot.com/products/artificial-intelligence/use-cases/send-personalized-sales-outreach)
- Clay waterfall enrichment queries providers in a user-set order and stops at the first hit. Credits are charged only at the provider that returns data. Claygent is a web-research agent for "last-mile" facts such as tech stack or announcements — [Clay agent docs](https://agent-docs.clay.com/clay-data-enrichment-how-it-works); [RevPartners Clay 101](https://blog.revpartners.io/en/revops-articles/clay-101-gtm-automation-guide-enrichment-claygent-workflows). Match-rate claims conflict: 78%+ (review) vs 90%+ (Clay) — [syncgtm review](https://syncgtm.com/blog/clay-review); [DemandLab](https://demandlabagency.com/blog/clay-waterfall-enrichment)
- Round robin in Clay is a community-built pattern, not a native feature — [Clay community](https://community.clay.com/x/support/hyh9swrwu8ni/implementing-round-robin-assignments-for-unique-sa)
- Apollo: verified emails and direct dials, and finds other decision-makers at the same account. Coverage is thinner and accuracy varies in niche manufacturing — [YTTAI roundup](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)
- Ownership-first routing: "if the account is owned, route to the owner". Only unowned accounts go to round robin or territory rules. Round robin is a selection method, not a routing architecture — [Unify](https://www.unifygtm.com/explore/crm-lead-routing-architecture-outbound); HubSpot tie-break: the existing account owner keeps the lead — [HubSpot lead assignment](https://www.hubspot.com/lead-assignement-rules)
- Outreach maps Prospect and Account Ownership to a Salesforce field — [Outreach support](https://support.outreach.io/hc/en-us/articles/13326163657499)
- Gong account-based rulesets: when one contact at an account replies or books, stop outreach to the whole account (an account-level suppression across reps) — [Gong help](https://help.gong.io/docs/configure-a-ruleset-for-account-based-outreach)
- Privyr: round robin, weighted distribution, user availability, and reassignment if a rep doesn't act within a set time. Up to 10 leads per recipient per round — [Privyr help](https://help.privyr.com/knowledge-base/automatic-lead-distribution/)
- TeleCRM distributes by round robin, location, workload, performance, or working hours. LeadSquared assigns by location, product, source, language, and capacity. Kylas has round robin on its Elevate tier — [TeleCRM blog](https://telecrm.in/blog/top-10-crm-software/); [Rework](https://resources.rework.com/tools/lead-management/best-leadsquared-alternatives); [Wortal](https://wortal.co/blogs/15-best-crm-software-in-india-for-small-businesses-in-2026/)
- Zoho (third-party WhatsApp integration): an inbound WhatsApp message is looked up by mobile number in Leads/Contacts, and a lead is created if there is no match — [Zoho Marketplace case study](https://www.zoho.com/marketplace/customers/abhinav-immigration-services.html). Filtering by Zia lead score is a vendor claim — [Edesy](https://edesy.in/whatsapp-crm/integrations/zoho-crm)
- IndiaMART enquiries reach CRMs via Push API (real-time) or Pull with a CRM key from Lead Manager settings. One third-party source says this is limited to paid sellers and that the Leads API is a paid add-on (unverified against IndiaMART docs) — [Salesvora](https://salesvora.com/blog/best-crm-for-indiamart-leads); [QuotaHit](https://www.quotahit.com/blog/indiamart-lead-auto-routing). Cratio describes pull-only on a fixed schedule — [Cratio, Apr 2026](https://cratio.com/blog/indiamart-lead-management)

### Inferences
- Badge-scan and capture tools solve entry. The gap for a manufacturer is turning a business-card photo plus a messy handwritten or voice note into a structured, owned record. Only one (self-promoting) product claims to ingest voice notes and cards together.
- For 4 reps and about 300 cards, "first-touch at the booth" (whoever spoke to them) plus an existing-account-owner check is a more natural rule than round robin. Conflicts (two cards from one company, collected by two reps) need explicit dedupe at the company level and a tie-break, as in the ownership-first pattern.

### Gaps
- Official Salesloft and Outreach docs on conflict resolution were not retrieved.
- Cvent, Bizzabo, and Swapcard follow-up features: only Swapcard is covered (in-app messaging and meetings during the show; data must be exported before access expires — [YTTAI](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)). Cvent and Bizzabo were not researched.
- TradeIndia, ExportersIndia, and Bitrix24 India mechanics were not retrieved.

---

## Q2. How follow-ups are generated, how deep personalisation goes, human approval, and guardrails

### Takeaway
The market has moved from "fully autonomous" back to draft-then-approve. HubSpot, 11x, and Artisan all now expose an approval mode, although Artisan's default is autonomous. Indian SME tools rely on fixed templates and auto-responders that send without review. On WhatsApp the real guardrails come from Meta (template approval, tiered daily limits, adaptive per-user marketing caps), not from the CRM.

### Cited Findings
- HubSpot Prospecting Agent: reps can require approval before anything sends, or turn on auto-send. Drafts trigger in-app notifications or a daily digest email. Credits are consumed per enrolled lead. The marketing page says 100 credits per lead covers the whole sequence; the KB wording differs — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent); [HubSpot](https://www.hubspot.com/products/artificial-intelligence/use-cases/send-personalized-sales-outreach)
- Artisan Ava: Copilot (approve each draft) vs Autopilot, set per campaign, default autonomous. Tone and CTAs can be locked and banned phrases set — [Revexa, 2026](https://revexa.io/en/blog/ai-sdr-approve-every-message)
- 11x Alice: review every message, named approver, or Autopilot, per segment. The guide advises reading 15–20 drafts on a new segment first — [Revexa](https://revexa.io/en/blog/11x-vs-artisan-vs-aisdr)
- AiSDR: one source says it has no per-message approval (only samples and first-campaign approval); another mentions a co-pilot mode for replies. Disputed — [Revexa](https://revexa.io/en/blog/ai-sdr-approve-every-message); [AiSDR blog](https://aisdr.com/blog/11x-vs-artisan/)
- Regie.ai generates personalised email copy from CRM data and needs accurate CRM data. 11x has limited handling of technical specs. Fireflies turns voice notes into summaries and action items but not outreach — [YTTAI roundup](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)
- The event-specific "Follow-Up Specialist" stages drafts in a daily queue. Custom quotes, engineering approvals, and RFQs are held for a human; research and CRM logging run autonomously (vendor self-description) — [YTTAI](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)
- Recommended cadence from a vendor blog: a personalised email within 48h, then a multi-touch sequence over about 3 weeks. It also claims a 5-touch cadence converts 15–25% of warm show leads (unverified) — [Sendspark](https://blog.sendspark.com/trade-show-follow-up); [SalesCloser](https://salescloser.ai/blog/the-ultimate-guide-to-automated-trade-show-lead-follow-up/)
- IndiaMART Lead Manager: instant reply, saved replies, quotation creation, notes, labels, email sync — [IndiaMART help](https://help.indiamart.com/knowledge-base/lead-manager)
- Privyr's WhatsApp auto-responder messages new leads from the business number even when the rep is offline — [Privyr](https://www.privyr.com/intro/indiamart). LeadSquared offers WhatsApp templates and autoresponders — [Wortal](https://wortal.co/blogs/15-best-crm-software-in-india-for-small-businesses-in-2026/)
- WhatsApp rules (secondary sources, about Oct 2026): outside the 24h customer window you must use a Meta-approved template. Approval takes from a few hours up to 24–48h. New accounts can message 250 users/day, rising through 2k/10k/100k to unlimited. Meta applies an adaptive per-user marketing cap (error 131049). TRAI DLT applies to SMS, not WhatsApp. Marketing rate is about ₹0.8631 per delivery from 1 Oct 2026 — [Vikram](https://vikramhere.com/blog/whatsapp-marketing-india/); [Orbixel](https://orbixellabs.in/blog/whatsapp-marketing-rules-india-dlt-trai/); [Compoundlab](https://compoundlab.in/blog/whatsapp-template-approval); [Getautobot](https://getautobot.app/blog/whatsapp-business-marketing-messages-india)
- TeleCRM WhatsApp Cloud API setup costs ₹1,999 one-time plus Meta fees — [Wortal](https://wortal.co/blogs/15-best-crm-software-in-india-for-small-businesses-in-2026/)

### Inferences
- A WhatsApp follow-up sent after the fair (the buyer hasn't messaged in the last 24h) must be a pre-approved template. Free-form LLM text only works inside a 24h window the buyer opened. So the agent should draft *template variables* for WhatsApp, use free-form text for email, and register the templates before the fair.
- Approval-gated drafting is now the mainstream best practice, which supports a "rep approves every draft" design for a 4-person team.

### Gaps
- Lavender (email coaching and scoring), Apollo's AI sequence approval, and Outreach/Salesloft AI (Kaia/Rhythm/Smart Email Assist) details were not retrieved.
- Hindi and regional-language generation support: no tool-specific evidence found. Gallabox, Interakt, AiSensy, and WATI-specific opt-out and frequency features were not retrieved.

---

## Q3. Reminders, SLAs, and escalation when a promised action (quote, sample) is overdue

### Takeaway
Reminders are generic tasks and timers everywhere. IndiaMART has manual reminders plus an auto "Follow-up" label. Privyr reassigns on inaction. I found no tool that extracts a *promise* ("will send quote by Friday") from a rep's notes and escalates it when it slips. That looks like a real gap.

### Cited Findings
- IndiaMART Lead Manager has a dedicated Reminders page, set from a contact. Reminders notify through the app, email, and SMS, and stop when marked complete. Contacts with reminders are auto-labelled "Follow-up". There are 7 default labels: Important, Contacted, Follow-up, Deal-done, Irrelevant, Negotiation, Quotation sent — [IndiaMART help: reminders](https://help.indiamart.com/?p=27039); [set reminder](https://help.indiamart.com/knowledge-base/set-reminder); [follow-up label](https://help.indiamart.com/knowledge-base/follow-up-label). An older (2019) "Remind me after two days" checkbox may be outdated — [IndiaMART help](https://help.indiamart.com/knowledge-base/can-i-send-reminder-to-buyer-using-the-set-reminder-feature-on-the-panel)
- Privyr reassigns a lead when a rep doesn't act within a configured time — [Privyr help](https://help.privyr.com/knowledge-base/automatic-lead-distribution/)
- Cratio's list of IndiaMART seller pain points: enquiries copied by hand into spreadsheets, forwarded via WhatsApp groups, manual assignment delays, "no follow-up beyond the first call, so leads die by Day 2", calls from personal numbers with no tracking, and a senior-rep bottleneck — [Cratio, Apr 2026](https://cratio.com/blog/indiamart-lead-management)
- Speed claims: show leads lose most recall value within 48h. One vendor says cutting follow-up time from 5 days to 24h works; another claims 30–40% more meetings with 24h voice-agent follow-up (unverified vendor claim) — [SalesCloser](https://salescloser.ai/blog/the-ultimate-guide-to-automated-trade-show-lead-follow-up/); [Expocall](https://www.expocall.ai/post/streamline-your-trade-show-leads-with-automated-trade-show-lead-tools)

### Inferences
- Opportunity: parse commitments from notes into dated obligations (quote, sample, drawing review) with an owner, an SLA, and escalation to the sales head. Generic reminders don't do this.

### Gaps
- LeadSquared, Kylas, and TeleCRM SLA and escalation rule specifics were not retrieved.

---

## Q4. Known weaknesses and criticism (AI SDRs)

### Takeaway
There is a strong 2025–26 backlash against autonomous AI SDRs: generic or hallucinated copy, near-zero replies in some deployments, domain-reputation damage, high churn, and rigid contracts. Commentary has converged on a hybrid model of AI research and drafting, human approval, and signal-based targeting. Much of the evidence is from competitors, so it is directional.

### Cited Findings
- Artisan's CEO conceded "extremely bad hallucinations" at launch, low response rates, and "relatively high churn" for first-generation AI SDRs. G2 reviewers call the copy bland — [11x vs Artisan, CRO Report](https://thecroreport.com/tools/ai-sdr/11x-vs-artisan/); [Medium review](https://saassalesdirector.medium.com/11x-ai-review-worth-the-hype-a33e89a9716f)
- ZoomInfo reportedly found 11x "performed significantly worse than SDR employees". One Trustpilot user reported 0 meetings. Reddit says contracts are non-negotiable with no performance guarantees — [Medium](https://saassalesdirector.medium.com/11x-ai-review-worth-the-hype-a33e89a9716f); [Trustpilot](https://fi.trustpilot.com/review/11x.ai); [Nexuscale](https://www.nexuscale.ai/blogs/ai-sdr-software-reddit-review-real-user-opinions-2026)
- Reddit sentiment (aggregator, unclear method): 18% positive, 34% mixed, 48% negative. Generic "LinkedIn cringe" copy triggers spam filters. An anecdote of about 1,400 emails with zero replies — [Discury](https://discury.io/report/best-ai-sales-outreach-tools-reddit-2025); [Abmatic](https://abmatic.ai/blog/ai-sdr-no-replies-diagnosis-and-fix)
- Deliverability: claim of a 38-point sender-reputation drop in 90 days (no primary source), and June 2026 reports of reply-rate collapses — [FirstSales](https://firstsales.io/blog/ai-sdr-mistakes/); [FirstSales churn](https://firstsales.io/blog/why-ai-sdrs-fail/)
- Bain Capital Ventures (as quoted by a vendor, Apr 2026): fully autonomous AI SDRs have not replaced human teams at scale — [Kwanzoo](https://www.kwanzoo.com/blog/why-first-gen-ai-sdrs-failed)
- AI outreach framed as a "tragedy of the commons" degrading B2B inboxes — [The Next Web](https://thenextweb.com/news/b2b-outreach-tragedy-of-the-commons); VC wariness since Dec 2024 (older) — [TechCrunch](https://techcrunch.com/2024/12/26/ai-sdr-startups-are-booming-so-why-are-vcs-wary)
- Salesloft has high licensing cost and a steep learning curve, and is complex for non-digital field sales — [YTTAI](https://www.ytt-ai.com/post/10-best-trade-show-lead-follow-up-tools-2026)

### Inferences
- Trade-fair leads are *warm*: the buyer met the rep. Most AI-SDR criticism concerns cold volume outreach, so a low-volume, approved, note-grounded follow-up avoids the main failure modes. It must cite only facts from the card and notes to avoid hallucinated personalisation.

### Gaps
- No independent deliverability benchmark found. Reddit threads not read directly.

---

## Q5. What IndiaMART offers sellers today, and what sellers complain about

### Takeaway
IndiaMART gives sellers a Lead Manager (an LMS and mobile CRM with replies, quotations, reminders, and labels), CRM APIs, and Busy accounting software. It is investing heavily in AI on the *buyer and operations* side (voice AI taking 80–100k buyer calls a day). Sellers complain about lead quality, shared or fake buy leads, leads vanishing to "Past Leads", and support. The paying-supplier base is flat at about 2.17 lakh, with Silver-tier churn rising and enquiries down 14% YoY, which makes seller retention through better lead conversion strategically relevant.

### Cited Findings
- Lead Manager centralises conversations across desktop, mobile, app, and email, and offers contact management, instant and saved replies, quotations, reminders, notes, labels, and email sync — [IndiaMART help](https://help.indiamart.com/knowledge-base/lead-manager); [How to use LMS](https://help.indiamart.com/knowledge-base/how-to-use-lms)
- Q2 FY27 (call on 27 Oct 2026): revenue ₹429 cr (+10%), net profit ₹91 cr, 2.17 lakh paying suppliers (net −615 QoQ, Silver churn). 12-month Silver retention is about 10% lower than 4–5 years ago. Gold and Platinum are about 50% of customers and about 75% of revenue. ARPU about ₹72k (+10%). 27M unique business enquiries (−14% YoY), partly from anti-scraping login walls (accepting a 10–15% enquiry loss) and Google AI Overviews — [GuruFocus call highlights](https://www.gurufocus.com/news/9146034/indiamart-intermesh-ltd-bom542726-q2-2027-earnings-call-highlights-revenue-climbs-10-as-ai-push-and-silver-churn-shape-the-outlook); [Inc42](https://inc42.com/buzz/indiamart-q2-profit-rises-10-yoy-to-%E2%82%B991-cr/); [Multibagg](https://www.multibagg.ai/market-pulse/articles/indiamart-enquiry-loss-data-strategy-concall-cmvw2ykpq000g2xub3tvf64b2)
- 20+ AI initiatives are live: pre-sales data prep, sales-meeting fixation, ticket resolution, catalogue design, category mapping, user verification. Voice AI has served about 80–100k buyers a day for over a year, generating buy leads and RFQs. Busy Infotech has 4.66 lakh cumulative licences (about 11k new in Q2) and revenue of ₹37 cr (+27%) — [GuruFocus](https://www.gurufocus.com/news/9146034/indiamart-intermesh-ltd-bom542726-q2-2027-earnings-call-highlights-revenue-climbs-10-as-ai-push-and-silver-churn-shape-the-outlook)
- Buy leads are non-exclusive. One vendor says each RFQ goes to 3–5 suppliers; sellers on review sites allege leads go to 10+ — [Cratio](https://cratio.com/blog/indiamart-lead-management); [ComplaintsBoard](https://www.complaintsboard.com/indiamart-b124473); [Trustpilot](https://nz.trustpilot.com/review/m.indiamart.com) (conflicting, anecdotal)
- Seller complaints (self-selected reviews): fake, irrelevant, or out-of-location leads; leads dropping straight into "Past Leads" within seconds (sellers blame bots); account blocks; unanswered refunds; missed 48h callback promises — [Trustpilot](https://nz.trustpilot.com/review/m.indiamart.com); [Trustpilot p3](https://ie.trustpilot.com/review/m.indiamart.com?page=3); [SmartCustomer, 1.8/5](https://www.smartcustomer.com/reviews/indiamart.com?page=10). Similar complaints exist about TradeIndia — [Trustpilot TradeIndia](https://es.trustpilot.com/review/tradeindia.com)
- A large third-party ecosystem (Privyr, Refrens, Vtiger, Salesmate, Cratio, and Chrome "IM leads extractor" extensions) exists to move IndiaMART leads into CRMs and WhatsApp, which suggests gaps in the native tooling — [Refrens](https://www.refrens.com/grow/top-crm-software-you-can-integrate-with-indiamart/); [Privyr](https://www.privyr.com/integrations/s/indiamart-crm); [Chrome store](https://chrome.google.com/webstore/detail/im-leads-extractor/amagddblcabjeejmknijohcnfpfadedh)

### Inferences
- IndiaMART's AI investment is buyer-side and internal-ops. Seller-side conversion (follow-up discipline, multi-rep ownership, offline leads from trade fairs) is underserved natively. A tool that brings offline fair leads into the same disciplined pipeline fits IndiaMART's retention problem with Silver sellers.
- Lead Manager has no native capture path for offline trade-fair leads (business cards). Nothing found suggests one.

### Gaps
- No official IndiaMART statistics on seller response times or Lead Manager usage were found. The investor deck was not fetched directly; figures come from call summaries.
- Whether IndiaMART's LMS supports sub-user and multi-rep auto-assignment natively was not confirmed.
- TradeIndia and ExportersIndia seller tools were not researched.
