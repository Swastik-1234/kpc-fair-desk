# AI SDR / sales-engagement tools and India B2B lead tools (teardown notes, as of Dec 2026)

Method note: About 21 searches and fetches. Primary sources reached: Meta WhatsApp pricing and messaging-limits docs, Salesloft developer Signals FAQ, Salesloft help (Conductor AI, via search snippet), IndiaMART help centre (Lead Manager index, reminders, CRM API pages via snippets), Wati support articles, Apollo release notes (via snippet). Apollo's knowledge base returned HTTP 403 to direct fetch. No Outreach support page was reachable. Much of the review and complaint material comes from third-party or competitor blogs, flagged where relevant. Items marked "background knowledge, unverified" come from pre-2026 product knowledge that was not re-confirmed in this session.

## Q1. What is the exact human-in-the-loop flow in 11x / Artisan / Apollo / Outreach (and Salesloft / Clay), and what do users complain about?

### Takeaway
Every vendor offers a spectrum from "review every message" to "autopilot", but the defaults differ. Artisan's Ava is autonomous by default (approval is opt-in). 11x lets you choose review, a named approver, or autopilot per segment. Apollo and Outreach handle it at the sequence-step level ("manual email" task vs "auto email" step). Salesloft is the strictest: AI-written cadence emails cannot be automated at all. Complaints converge on generic or obviously-AI copy, deliverability damage, hallucinated facts, poor meeting quality, and contract and cancellation friction (especially 11x).

### Cited Findings
**Approval modes, per vendor**
- 11x (product now "Outbound", formerly Alice): modes are review every message, a named approver, or Autopilot, set "per segment and per motion". Docs advise "Don't start on autopilot". Drafts are editable. The review UI is not documented publicly. — [Revexa, approve-every-message roundup](https://revexa.io/en/blog/ai-sdr-approve-every-message)
- Artisan (Ava): a "Require approval before sending" setting. When on, "every message Ava generates waits for your approval". When off, Ava "sends messages on her own once a campaign is live". The default is autonomous. Drafts can be regenerated. — [Revexa](https://revexa.io/en/blog/ai-sdr-approve-every-message); [Artisan product page](https://www.artisan.co/ai-sales-agent) ("review and approve all outreach before it goes out")
- Artisan's controls are described as basic (approve sends, budget caps). There is no true staging mode to review a full batch of drafts before anything goes out, and no rule-based routing (for example, auto-send to some segments, review others). — [Bitscale review (competitor)](https://bitscale.ai/blogs/artisan-ai-review)
- Unless approvals are switched on, the first emails go out without a human read. — [Knock-AI review](https://www.knock-ai.com/blog/artisan-ai-review)
- Apollo has two step types. Manual email tasks are where you "Review, personalize, and send an email". Automatic email steps "send without someone completing a task". AI research personalises a custom email per contact inside a sequence step. Apollo's agents propose sequences and the user approves each one before launch. — [Revexa](https://revexa.io/en/blog/ai-sdr-approve-every-message); [Apollo KB: Use AI Research](https://knowledge.apollo.io/hc/en-us/articles/29436100461837-Use-AI-Research) (403 on fetch; title and snippet only); [Apollo KB: Writing Assistant](https://knowledge.apollo.io/hc/en-us/articles/15396174946445-Use-the-Writing-Assistant-to-Compose-Emails)
- Through the Apollo MCP, for agent-led research and validation, "your AI tool explains the cost and asks for approval before proceeding" (a credit-cost approval gate). — [Apollo KB: Apollo MCP](https://knowledge.apollo.io/hc/en-us/articles/45119679436557-Use-Apollo-MCP-with-AI-Tools-to-Run-Your-GTM-Workflow)
- Outreach: Manual Email steps wait for the rep and Auto Email steps send automatically. The Personalization Agent "can be configured to send autonomously without manual review". Drafts can be edited, and email tasks can be completed from mobile. — [Revexa](https://revexa.io/en/blog/ai-sdr-approve-every-message)
- Salesloft: "Automate this Step checkbox is not available for AI-generated email steps". AI-written emails always pass through the rep, while template emails can be automated. — [Revexa](https://revexa.io/en/blog/ai-sdr-approve-every-message)
- Clay Sequencer: approval happens per campaign. Launch is the checkpoint, after which new leads "will automatically be sequenced". There is no per-message review queue, and Claygent itself does not send. — [Revexa](https://revexa.io/en/blog/ai-sdr-approve-every-message)

**Research and enrichment**
- Clay waterfall: Clay queries a list of providers in order and stops when one returns an acceptable answer. A single confidence threshold "decides what counts as found". Clay recommends a strict threshold for cold outreach because "a wrong value is worse than a missing one". Credits are charged only at the provider that returns the match. — [Clay guide: Waterfall Enrichment](https://www.clay.com/guides/waterfall-enrichment)
- Claygent is Clay's AI web-research agent for facts that data providers do not sell. It reads only public pages (nothing behind a login) and is often placed last in the waterfall as a fallback. — [RevPartners Clay 101](https://blog.revpartners.io/en/revops-articles/clay-101-gtm-automation-guide-enrichment-claygent-workflows); [Findymail](https://www.findymail.com/blog/clay-data-enrichment/)
- Claimed waterfall email coverage is about 85–92% for four providers. These are vendor-affiliated figures, not verified. — [Demandlab](https://demandlabagency.com/blog/clay-waterfall-enrichment)
- Apollo made waterfall enrichment the default for finding emails and phone numbers. It checks Apollo's own database first, then cascades through 20+ data partners, and can use several credits per record. — [Apollo Release Notes 2025](https://knowledge.apollo.io/hc/en-us/articles/34072157047309-Release-Notes-2025); [La Growth Machine review](https://lagrowthmachine.com/apollo-io-review/)
- Outreach Research Agent: it surfaces targeting signals from conversations, engagements, and public sources, and refreshes account research on a daily, weekly, or monthly schedule. It can draw on internal sources such as emails and Kaia-recorded meetings and calls. — [Outreach release notes Aug 2025](https://support.outreach.io/support/solutions/articles/159000426521); [Amplify Plus datasheet](https://www.outreach.ai/datasheets/amplify-plus)
- Outreach Smart Email Assist drafts new emails, replies, and post-call follow-ups using past interactions and pipeline context. — [Amplify Plus datasheet](https://www.outreach.ai/datasheets/amplify-plus); [aisalestools review](https://aisalestools.ai/reviews/outreach-review/)

**Guardrails**
- Artisan offers escalation rules, account-owner awareness, exclusion and do-not-contact lists, locked tone and CTAs, banned phrases, and rules for when a human steps in. — [LeadHaste on Artisan guardrails](https://leadhaste.com/blog/artisan-ai); [G2 Artisan listing](https://www.g2.com/products/artisan-artisan/reviews)
- Clay's guidance is to set a strict confidence threshold for outreach-facing fields, because a wrong value is worse than a missing one. — [Clay guide](https://www.clay.com/guides/waterfall-enrichment)
- A general industry guardrail pattern (not Outreach.io-specific): cap sends at about 30–50 per inbox per day, and flag guidance that conflicts with campaign foundations for accept or reject. — [CallSine help (a different product)](https://intercom.help/callsine/en/articles/11985530-guardrails-for-the-outreach-agent)
- Design principle: "a rule that lives in the agent's instructions is a request. A send tool that can only queue for human approval is a control." — [DEV Community, guardrails post](https://dev.to/gro_growth_bb523ec65f0aae/building-ai-outbound-that-wont-get-you-fired-guardrails-audit-logs-and-human-in-the-loop-4ml5)

**Complaints**
- 11x: the most consistent complaint is that outreach "doesn't feel personal enough". Email quality is inconsistent and recipients often recognise it as AI-generated. — [MarketBetter 11x review](https://marketbetter.ai/blog/11x-ai-review-2026/); [RevOps Report](https://therevopsreport.com/tools/11x/)
- 11x: Reddit complaints centre on deliverability struggles, generic replies, and meetings that look good in the dashboard but convert poorly. — [Ciela, 11x Reddit review](https://ciela.ai/blogs/11x-ai-reddit-review)
- 11x: TechCrunch (Mar 2025) reported customers saying the product was "hallucinating" or would not load. It also reported 11x listing logos (including ZoomInfo) as customers when those companies denied using it. ZoomInfo said the trial performed significantly worse than its SDRs. — [TechCrunch](https://techcrunch.com/2025/03/24/a16z-and-benchmark-backed-11x-has-been-claiming-customers-it-doesnt-have/)
- 11x: one tester spent about $9k on about 9k messages and concluded the product needs a full-time person to run it. Others report contract and cancellation friction, and one was told the tool "does not make much sense" without a large TAM. — [Medium tester](https://saassalesdirector.medium.com/11x-ai-review-worth-the-hype-a33e89a9716f); [Papaluca Substack](https://matteopapaluca.substack.com/p/i-tried-canceling-an-ai-sdr-contract-with-11x)
- 11x pricing is reported at about $5k–$15k+ per month and is opaque (sales-led). — [SyncGTM](https://syncgtm.com/blog/11x-ai-review)
- Artisan: the first emails go out unreviewed by default, and there is no batch staging. — [Bitscale](https://bitscale.ai/blogs/artisan-ai-review); [Knock-AI](https://www.knock-ai.com/blog/artisan-ai-review)
- Outreach: a summary of 100+ reviews (by a competitor) covers complexity and cost. — [Salesforge analysis](https://www.salesforge.ai/blog/outreach-io-reviews)
- Apollo: enrichment credit burn from waterfalls, and data accuracy questions. — [SyncGTM Apollo review](https://syncgtm.com/blog/apollo-io-review)

### Inferences
- The industry convention is a per-segment or per-step autonomy dial. Salesloft's rule that AI-written emails can never be auto-sent is the most conservative reference point. For a high-stakes B2B seller tool, "review by default, earn autonomy per segment" (11x's advice) matches what users say they want after being burned.
- Most complaints come from autonomous volume (generic copy, deliverability, hallucinations), not from the review step itself. A review queue that shows the source of each personalised fact would address the hallucination complaint directly. I did not find any vendor documenting that it does this.

### Gaps
- No vendor's review-queue UI was documented in detail in sources I could reach (11x, Artisan, Outreach). Fields such as cited research snippets, confidence, and diff vs template remain unknown.
- Reply detection and stop rules were not confirmed from primary docs in this session. Background knowledge, unverified: Outreach sequence "rulesets" and Apollo and Salesloft settings stop a prospect's sequence on reply, bounce, or out-of-office, and Outreach's Kaia is a real-time call assistant (transcription and cue cards), not an email agent.
- Manager analytics per vendor (reply rate, meetings booked, step performance, AI-draft edit rate) were not confirmed from primary sources.
- Clay's exact confidence-score computation and which providers return one are not documented in what I found.
- Apollo KB pages returned 403, so Apollo's AI-email step details rest on titles, snippets, and third-party summaries.

## Q2. How do Salesloft Rhythm and Outreach rank and explain the next task?

### Takeaway
Salesloft Rhythm is the clearest documented case. Signals (first-party or partner) trigger "plays" that create tasks. Conductor AI ranks the Rhythm Focus Zone using a Buyer Engagement model (and, for opportunity work, a Deal Priority Score). Each task carries an explanation taken from the signal's indicator description ("Email John because he did X"). Outreach's prioritisation story is less clear: its own datasheet describes automated targeting of "who to work on next" plus sortable task lists, and reviewers disagree on whether it has a single ranked queue.

### Cited Findings
- Rhythm has two zones. The Rhythm Focus Zone is "prioritized by AI to help accomplish the most important tasks first". The Cadence Focus Zone runs your created cadence steps in order. — [Salesloft Focus Zones page](https://www.salesloft.com/platform/rhythm/focus-zones); [Salesloft help: Conductor AI](https://help.salesloft.com/s/article/Salesloft-Conductor-AI)
- Conductor AI ranks open-opportunity tasks by the likelihood that the activity leads to a closed deal, using the activity's Deal Priority Score. Prospecting tasks are ranked by Buyer Engagement. — [Salesloft help: Conductor AI](https://help.salesloft.com/s/article/Salesloft-Conductor-AI)
- Signal mechanics: a signal is registered to an integration, and a play (1:1 with a signal type) fires when the signal's true/false indicators match. The task goes into the owner's queue. Account-level signals route to the most engaged person on the account in the last 30 days, then the last person the owner contacted, then the last person anyone contacted. — [Salesloft Signals FAQ](https://developers.salesloft.com/docs/platform/rhythm-resources/signals-faq/)
- Explainability: "Whenever a task is created, the Signal that triggered it will show as the explainability for that Task (Ex. Email John because he did X)". The signal description also appears in the Live Feed. — [Salesloft Signals FAQ](https://developers.salesloft.com/docs/platform/rhythm-resources/signals-faq/)
- The Buyer Engagement model prioritises everything in the Rhythm focus zone. A new signal source does not affect the Buyer Engagement score until it has been sent consistently for about 4–6 months. The `urgency` field in signal payloads is currently ignored. — [Salesloft Signals FAQ](https://developers.salesloft.com/docs/platform/rhythm-resources/signals-faq/)
- Tasks can be run from a Rhythm sidebar in the CRM. — [Salesloft help: Rhythm Sidebar](https://help.salesloft.com/s/article/Rhythm-Sidebar)
- Third-party criticism: Rhythm sometimes ranks cold leads above hot ones, and its outcome claims are vendor-reported with no published methodology. — [Wonit Q&A](https://wonit.ai/questions/salesloft-rhythm-ai-prioritizes-cold-leads); [Docket Salesloft review](https://www.docket.io/resources/research/salesloft-review)
- Outreach Amplify Core: "automated account and prospect targeting identifies who to work on next". Task management lets users view, sort, and run call and email tasks. — [Outreach Amplify Core datasheet](https://www.outreach.ai/datasheets/amplify-core)
- Sources conflict on Outreach. One review says Amplify agents prioritise outreach on engagement signals. Another says Outreach "does not have an equivalent single-queue prioritization layer" and that its AI sits inside individual modules. — [Vantaige](https://vantaige.io/ai-tool/outreach-io); [Docket review](https://www.docket.io/resources/research/salesloft-review)

### Inferences
- The proven pattern is signal → rule (play) → task with a one-line "because" sentence → ranked by an engagement or deal-likelihood model. The explanation text comes from the triggering rule, not from the ranking model. Salesloft does not explain why task A ranks above task B, only why each task exists.
- Rhythm's 4–6 month warm-up for new signals means a cold-start product needs rule-based ranking (recency, stated intent, deal value) before any learned model.

### Gaps
- Outreach's official support docs on task prioritisation and explanations were not reachable. Whether Outreach ranks a single "what next" inbox is unresolved.
- Salesloft task expiry and deduplication rules are not in the Signals FAQ.

## Q3. What does IndiaMART Lead Manager offer sellers today, screen by screen? (plus TradeIndia)

### Takeaway
IndiaMART Lead Manager (LMS) is a chat-style unified inbox across desktop, mobile site, app, and email. Its documented features are contacts, instant reply, saved replies, quotation creation, reminders, notes, labels, enquiries, and email sync, plus a reminder page with filters. Leads leave the panel through a Pull API (key-based, rate-limited) and a Push API (webhook), both on paid plans, with documented Zoho CRM integrations. I could not confirm native team sharing or WhatsApp and click-to-call features from IndiaMART's help pages. TradeIndia's lead-manager and API story is poorly documented.

### Cited Findings
- Lead Manager is designed to "organize, manage and track all your leads" and shows buyer conversations across desktop, mobile site, app, and emails in one place. — [IndiaMART help: Lead Manager](https://help.indiamart.com/knowledge-base/lead-manager)
- Feature list from IndiaMART help: (1) Manage Contacts, (2) Send Instant Reply, (3) Saved Replies, (4) Create Quotation, (5) Reminder, (6) Notes, (7) Labels, (8) Enquiry, (9) Email Syncing. There is also a "Reminder page and Filter enhancement" article. — [IndiaMART help: Lead Manager](https://help.indiamart.com/knowledge-base/lead-manager); [How to use LMS](https://help.indiamart.com/knowledge-base/how-to-use-lms)
- Reminders: open a contact, click "Set Reminder", pick a date and time, and use or edit the default note text. A reminder alert goes out by email, SMS, and app notification 15 minutes before the scheduled time. Reminder notifications can be enabled or disabled. — [IndiaMART help: Set reminder](https://help.indiamart.com/knowledge-base/set-reminder); [Video lead manager](https://help.indiamart.com/lead-manager/)
- Notes help the seller remember conversations with buyers. Labels and notes together categorise each lead and track its progress. — [IndiaMART help: Using Lead Manager](https://help.indiamart.com/article-categories/selling-on-indiamart/lead-manager/use-lead-manager/)
- Contact search works by name, city, company name, and mobile number. Replies are typed in the chat reply box. — [IndiaMART help: Using Lead Manager](https://help.indiamart.com/article-categories/selling-on-indiamart/lead-manager/use-lead-manager/)
- Quotations can be sent against BuyLeads and enquiries. — [IndiaMART help: Sending Quotation](https://help.indiamart.com/article-categories/selling-on-indiamart/bulead-enquiries/send-quotation/)
- BuyLeads can be searched and purchased by product name in the app. — [IndiaMART App Store listing](https://apps.apple.com/us/app/indiamart-b2b-marketplace-app/id668561641)
- CRM Pull API: the key is generated on the CRM API key page. V1 and V2 keys differ and work only with their matching URLs, and IndiaMART recommends migrating to V2. — [IndiaMART help: Zoho CRM integration](https://help.indiamart.com/knowledge-base/lms-zoho-crm-integration/); [IndiaMART dev-help: Why migrate to V2](https://dev-help.indiamart.com/knowledge-base/why-migrate-lms-crm-api-v2/)
- Push API: real-time lead push to a CRM (Zoho guide). Pull keys reportedly expire after 7 days of inactivity. — [IndiaMART help: Push API with Zoho](https://help.indiamart.com/knowledge-base/integrating-indiamarts-lead-manager-with-zoho-crm-in-real-time)
- Third-party claims (unverified): the Pull API is capped at about 5 calls per minute, returns up to 365 days of leads, and blocks the key for 15 minutes if exceeded. Push is enabled in the seller panel after an OTP and sometimes needs an account manager. Both APIs require paid plans. — [SalesShuru](https://www.salesshuru.com/blog/call-indiamart-buyleads-fast/); [Wetroo](https://wetroo.com/blog/indiamart-crm-integration); [WA.Expert](https://wa.expert/pages/connect-indiamart-to-whatsapp); [WigglyWorks](https://wigglyworks.com/blog/connect-indiamart-leads-to-whatsapp-crm/)
- Team sharing is offered by third-party CRMs (for example RMDialer, which distributes IndiaMART enquiries among chosen salespeople), not confirmed as native. — [RMDialer](https://rmdialer.com/indiamart-lead-management-software/)
- IndiaMART's COO stresses speed of response to buyer enquiries as a success factor. — [IndiaMART corporate blog](https://corporate.indiamart.com/2024/04/24/indiamart-coo-dinesh-gulati-shares-mantra-for-unlocking-b2b-success/)
- TradeIndia sources conflict. One integration guide says TradeIndia has no public API and suggests email parsing or CSV export. Another integration document lists a TradeIndia pull endpoint with an integration key. Neither is official. — [Vedain](https://vedain.com/blog/how-to-integrate-indiamart-and-justdial-leads-directly-into-your-crm-step-by-step-guide); [Skool-hosted integration doc](https://assets.skool.com/f/c4611084c2ce4f41ac3ed0262e49531c/a57e17d0fac84f49a1912504fb3dcb3430bedcc4abbd4442a7a6df2694e19bbf)

### Inferences
- Lead Manager is a conversation inbox with light CRM features (labels as status, notes, reminders). It has no AI drafting, prioritised next-action list, or pipeline analytics that I could find. The Push and Pull APIs and a cottage industry of third-party "IndiaMART → WhatsApp/CRM" connectors suggest sellers routinely move leads out of the panel to work them.

### Gaps
- I could not confirm native team member and sub-user sharing, a WhatsApp button, or click-to-call or masked calling (PNS) inside Lead Manager from IndiaMART help pages. Background knowledge, unverified: the seller app shows buyer contacts with call and WhatsApp actions, and IndiaMART offers multi-user access on paid packages.
- No screenshot-level screen inventory (inbox list, filters such as unread or replied, BuyLead tab) was available in text form.
- TradeIndia's seller lead-manager features are undocumented in the sources reached.

## Q4. What WhatsApp Business rules (Meta, 2025–2026) affect follow-ups, and how do WATI and Interakt handle templates, opt-in, inbox, broadcasts, and CRM?

### Takeaway
Since July 1, 2025, Meta has charged per delivered template message (marketing, utility, authentication). On October 1, 2026 the in-window freebies ended: service replies inside the 24-hour customer-service window are free only up to 1,000 per number per month, and utility templates inside the window are now charged. Click-to-WhatsApp-ad entry points still open a 7-day free window. Outside the 24-hour window, only approved templates can be sent. Meta auto-recategorises "utility" templates that read as marketing (since April 2025), and messaging limits are set per business portfolio (250 → 2k → 10k → 100k → unlimited unique recipients per rolling 24 hours). WATI and Interakt are BSP layers that add a shared inbox, assignment, broadcasts, and CRM connectors on top of these rules.

### Cited Findings
**Meta rules (primary)**
- Per-message pricing has applied since July 1, 2025, replacing conversation pricing. Charges apply only to delivered messages, and user-to-business messages are free. Rates vary by category and recipient country. — [Meta: WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- The customer service window opens when a user messages or calls, lasts 24 hours, and resets with each user message. Inside it, free-form (non-template) messages are allowed. Outside it, only templates can be sent. — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Since Oct 1, 2026, service messages are charged beyond 1,000 free per phone number per month (no rollover). Utility templates sent in an open window, free since July 2025, are now charged. Businesses need a payment method on file by Sep 30, 2026, or service messages stop delivering after the free tier. — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Free entry point: a Click-to-WhatsApp ad (Android or iOS) opens a window of up to 7 days in which marketing, utility, authentication, and service messages are free. — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Volume tiers apply only to utility and authentication messages, aggregated per portfolio monthly. — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- India: marketing rates rose Jan 1, 2026. Effective Jan 1, 2027, USD rate-card rates for India decrease while INR rates for India stay the same. INR-billed accounts must migrate by Dec 31, 2026. Rate changes happen only on the first day of a quarter. — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- A new "Meta Business Agent" non-template category was added July 1, 2026, billed per token ($2 per million tokens). — [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Example US rates: about $0.025 per marketing message and about $0.0034 per utility, authentication, or service message. — [DragApp](https://www.dragapp.com/blog/whatsapp-business-api-pricing/)
- Source conflict: one source noted that parts of Meta's developer page still said in-window messages were free as of Oct 13, 2026. Meta's pricing page fetched for these notes states the Oct 1, 2026 change. — [Gradezilla](https://gradezilla.org/whatsapp-business-api-pricing/) vs [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing)
- Messaging limits are set at the business-portfolio level and shared across all numbers. They count unique recipients messaged outside service windows in a rolling 24 hours. Portfolios start at 250 and reach 2,000 through business verification, partner verification, or 2,000 high-quality delivered messages in 30 days. Above that, limits auto-scale to 10k, 100k, and unlimited within about 6 hours once quality is high and at least half the current limit was used in the last 7 days. — [Meta: Messaging limits](https://developers.facebook.com/docs/whatsapp/messaging-limits)

**Templates (via WATI docs)**
- There are three categories: Utility (transactional and opt-in confirmations), Authentication, and Marketing. — [Wati: template categories](https://support.wati.io/en/articles/11463498-understanding-template-message-categories)
- Since April 9, 2025, Meta can recategorise a Utility submission as Marketing if it does not clearly reflect a customer-initiated action, and bills it at marketing rates. Review typically takes 30 minutes to 24 hours. Templates are read-only while "Pending". Wati advises preparing templates at least 24 hours before a campaign. Appeals are allowed within 60 days. — [Wati: Meta's template approval updates](https://support.wati.io/en/articles/12320234-understanding-meta-s-latest-updates-on-template-approval)
- Quality: if users frequently block or report messages, the template's quality rating drops. Templates rated Medium or Low can be paused or disabled by Meta. — [Wati: template masterclass](https://support.wati.io/en/articles/12469425-template-messages-masterclass-understand-how-they-work)
- Interakt and BSPs generally: template approval takes about 24–48 hours (third-party claim). Full setup including Meta business verification takes about 1–2 weeks. — [Dupple Interakt review](https://dupple.com/reviews/interakt); [respond.io Interakt review](https://respond.io/blog/interakt-review)

**Opt-in, inbox, broadcasts, CRM**
- WATI: broadcasts must use pre-approved templates sent to opted-in contacts. Explicit opt-in is required for marketing, and opt-out must be easy. — [Wati broadcast article](https://www.wati.io/geo/what-is-the-best-tool-for-sending-whatsapp-broadcast-messages); [Wati template masterclass](https://support.wati.io/en/articles/12469425-template-messages-masterclass-understand-how-they-work)
- WATI shared inbox: multiple agents, conversation assignment, internal notes, canned replies, contact attributes and custom fields, and basic automation and routing rules. Reviewers call the routing "basic". — [Dupple Wati review](https://dupple.com/reviews/wati); [Hackceleration](https://hackceleration.com/labs/review/wati); [MV3 Marketing on WATI for B2B leads](https://www.mv3marketing.com/blog/wati-io-for-b2b-saas-and-agency-teams-a-practical-guide-to-whatsapp-based-lead-engagement-and-support/)
- Interakt: a shared team inbox with quick replies, agent assignment, labels, and auto-assignment rules. It bundles broadcasts, a sales CRM with pipelines, and a no-code chatbot. Contacts can be imported by CSV or a CRM connector, and Shopify integration is native (abandoned cart, COD confirmation). Its API supports reading templates and assigning chats by agent email. — [respond.io Interakt review](https://respond.io/blog/interakt-review); [SoftwareSuggest](https://www.softwaresuggest.com/interakt-whatsapp-business); [Delveant](https://delveant.com/blog/best-crm-for-whatsapp/); [AnythingMCP Interakt guide](https://anythingmcp.com/guides/interakt-to-mcp)

### Inferences
- For a lead-follow-up product: the first follow-up to an IndiaMART buyer who has not messaged the seller's WhatsApp number must be an approved template, likely categorised as Marketing (because the buyer did not initiate on WhatsApp) and therefore paid. Once the buyer replies, a 24-hour window opens for free-form replies (free up to 1,000 per month per number since Oct 2026). Rolling 24-hour unique-recipient limits (starting at 250 for unverified portfolios) cap cold follow-up volume for new SMB numbers.
- Template quality (blocks and reports) directly throttles sending, which creates a natural "no-spam" guardrail an AI follow-up tool should surface.

### Gaps
- Exact INR per-message rates for India (in Meta's downloadable rate cards, not read).
- Meta's per-user marketing-message frequency caps and opt-out (STOP) handling were not covered on the pages fetched.
- Official WATI and Interakt docs on assignment-rule types (round-robin, by tag) and their exact CRM connector lists (Zoho, LeadSquared, HubSpot) were not confirmed. Background knowledge, unverified: both offer round-robin auto-assignment and Zoho, HubSpot, and LeadSquared integrations, and Interakt is owned by Jio Haptik.

## Q5. How do Indian SMB manufacturers typically follow up (WhatsApp, phone, email)?

### Takeaway
I found no independent survey data. Vendor and agency sources consistently describe enquiries from IndiaMART, TradeIndia, websites, and referrals landing in personal WhatsApp threads and spreadsheets, with slow first responses and missed follow-ups. The recommended remedy is an instant WhatsApp acknowledgement, scheduled reminders, and logged calls.

### Cited Findings
- Enquiries from IndiaMART, TradeIndia, websites, and referrals land in WhatsApp threads or spreadsheets, where follow-ups are missed. Most leads get a slow first response and inconsistent follow-up (vendor claim). — [themayankjain.com](https://themayankjain.com/lead-management-automation-for-msmes); [VSCRM](https://vscrm.in/crm-for-msme-india)
- One suggested cadence sends reminders on Day 1, 3, 5, 7, 14, and 30 (vendor). — [DigitalPilots](https://digitalpilots.in/blog/best-crm-msme-india-2026)
- Warning: "five follow-ups in 24 hours" is how a sender gets reported on WhatsApp (vendor caution). — [IndiaDatabase](https://www.indiadatabase.in/blog/whatsapp-marketing-msme-india)
- Vendor advice for IndiaMART BuyLeads: call before competitors do, since speed of first contact matters. — [SalesShuru](https://www.salesshuru.com/blog/call-indiamart-buyleads-fast/)
- A cluster of products (WA.Expert, Zublox, WigglyWorks) exists purely to forward IndiaMART leads into WhatsApp and a CRM, which shows that WhatsApp-first follow-up is the common practice. — [WA.Expert](https://wa.expert/pages/connect-indiamart-to-whatsapp); [Zublox](https://www.zublox.com/blog/indiamart-leads-crm-whatsapp.html); [WigglyWorks](https://wigglyworks.com/blog/connect-indiamart-leads-to-whatsapp-crm/)

### Inferences
- The typical order appears to be: a phone call or WhatsApp within minutes for BuyLeads (competitive), WhatsApp for the catalogue, price list, and quotation, and email mostly for formal quotations and POs. This is inferred from vendor material, not measured.

### Gaps
- There is no primary survey (CII, FICCI, MSME ministry, or IndiaMART's own data) on channel mix or response times. This needs a dedicated search or IndiaMART investor material.
