# CRM sales workflows after a trade fair: HubSpot, Salesforce, Zoho

Research date: 2026-12-13. Budget-limited pass (about 17 tool calls). Primary vendor docs were used where they could be fetched (knowledge.hubspot.com, help.salesforce.com, zoho.com tutorials). Several help.salesforce.com and Zoho help pages returned 404 or rendering errors, so some Salesforce and Zoho points rest on search-result snippets or third-party blogs, flagged inline. Anything not confirmed in this pass is listed under Gaps, not stated as fact.

Naming note: Salesforce's "Agentforce SDR" was renamed "Agentforce Lead Nurturing" and then "Agentforce Engagement" in current help docs. Older Trailhead and blog material still uses "SDR". — [Salesforce Help search snippet: Agentforce Engagement Overview](https://help.salesforce.com/s/articleView?language=en_US&id=sales.sales_agent_sdr_intro.htm&type=5); [eesel.ai, updated 2026-09-27](https://www.eesel.ai/blog/agentforce-sales-development)

---

## What statuses and states do leads, tasks and AI drafts move through in each?

### Takeaway
HubSpot has an explicit Leads object with a fixed five-stage default pipeline and built-in automatic moves (outreach sent moves a lead to Attempting, a reply moves it to Connected). Its prospecting-agent drafts only show queue tabs ("Ready to launch", "In progress"), not a full draft lifecycle. Salesforce Engagement-agent emails move through a review queue with a configurable expiry (cancel or send anyway). Zoho's lifecycle states come mainly from its approval process (pending and locked, then approved, rejected or delegated) and from Blueprint.

### Cited Findings
**HubSpot leads**
- Default Lead pipeline stages are New, Attempting, Connected, Qualified and Disqualified. — [HubSpot KB: set up lead pipeline automation](https://knowledge.hubspot.com/object-settings/set-up-lead-pipeline-automation)
- Default automation moves a lead to Attempting when a user completes outreach (sends an email or LinkedIn message, makes a call, or schedules a meeting). It moves the lead to Connected when the lead connects, for example by replying to an email. These two progressions are on by default and cannot be modified. — [HubSpot KB: lead pipeline automation](https://knowledge.hubspot.com/object-settings/set-up-lead-pipeline-automation)
- If a lead is manually moved back to New after reaching Connected, a later Connected call will not move it forward again. Leads in custom pipelines are not eligible for default stage automation. — [HubSpot KB: lead pipeline automation](https://knowledge.hubspot.com/object-settings/set-up-lead-pipeline-automation)
- A separate legacy contact property, "Lead Status", has different values: New, Open, In Progress, Open Deal, Unqualified, Attempted to Contact, Connected, Bad Timing. It describes sub-stages within the Sales Qualified Lead lifecycle stage. It is easy to confuse with Lead object stages. — [HubSpot blog: lead status](https://blog.hubspot.com/customers/manage-sales-process-hubspot-lead-status); [HubSpot KB: default lead properties](https://knowledge.hubspot.com/properties/hubspots-default-lead-properties)

**HubSpot prospecting-agent drafts**
- The only named states are the Outreach queue tabs "Ready to launch" and "In progress". A draft can be regenerated individually ("regenerate email") or all at once ("Regenerate all"), edited and saved ("Save email updates"), and then launched with "Start outreach". — [HubSpot KB: use the prospecting agent](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)
- Only manually enrolled contacts can be unenrolled (Outreach queue > select > "Unenroll" > "Unenroll contact"). — [HubSpot KB: use the prospecting agent](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)

**Salesforce Engagement (formerly SDR) agent emails**
- With Review Before Send on, each generated email is queued for the prospect owner to review. Queued emails appear in the prospect's Activity Timeline and in the Engagement Control Center. — [Salesforce Help: Work with Your Lead Nurturing Agent](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_work_with.htm&language=en_US&type=5)
- The review window can be set from one hour to 14 days. On expiry the setting either cancels the outreach or sends the email anyway. — [Salesforce Help search snippet: Build Your Lead Nurturing Agent](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_setup_agent_builder.htm&language=en_US&type=5) (snippet only; the full page was not fetched)
- A user can stop outreach with "Cancel Agent Outreach" next to the next scheduled email in the Activity Timeline. If an error occurs while generating or scheduling, the agent cancels all outreach to that prospect and logs the error on the timeline. — [Salesforce Help: Work with Your Lead Nurturing Agent](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_work_with.htm&language=en_US&type=5)
- Implied email states: generated, queued for review, approved or sent, cancelled (manually, by error, or by window expiry), and sent on expiry. This list is my synthesis of the two items above, not a documented status enum.

**Zoho approval process states**
- A record pending approval is locked against editing and shown as locked in list view. It can be converted, edited or deleted only after approval. Approvers can approve, reject, or delegate to another user. — [Zoho CRM tutorial: Approval Process Overview](https://www.zoho.com/crm/tutorials/approval-process/overview.html)
- Resubmission window after rejection: Zoho's sources conflict. The overview says 60 days and a Zoho FAQ says 180 days. A resubmitted record that matches no approval-rule criteria is unlocked. — [Zoho tutorial overview](https://www.zoho.com/crm/tutorials/approval-process/overview.html) vs [Zoho FAQ: approval process](https://help.zoho.com/portal/en/kb/crm/faqs/approval-process/articles/faqs-on-approval-process)
- Zoho also has a separate "Review Process", which unlike approval cannot delegate a record to another user. — [Zoho KB: Review vs Approval](https://help.zoho.com/portal/en/kb/crm/process-management/review-process/articles/comparison-between-review-process-and-approval-process)
- A third-party guide says a record inside a Blueprint cannot enter an approval process, so a Blueprint should end before approval begins. This is unverified against Zoho docs. — [clixlogix (third party)](https://www.clixlogix.com/zoho-crm-approval-process-2026/)

### Inferences
- HubSpot's "outreach logged moves the stage to Attempting, reply moves it to Connected" is a clean, low-config model that a post-fair lead tool could copy. These are activity-driven state changes with no manual status upkeep.
- None of the three exposes a rich, named draft-lifecycle enum in its docs. A product with explicit draft states (drafted, needs review, approved, scheduled, sent, cancelled, expired) and an audit of who moved each draft would be more transparent than any of them.

### Gaps
- Task statuses (for example HubSpot "Not started/Completed", Salesforce "Not Started/In Progress/Completed", Zoho task statuses) were not verified in this pass.
- Salesforce Lead Status picklist defaults and Zoho Lead Status defaults were not verified.
- Zoho Blueprint transition mechanics (before/during/after transition, mandatory fields) could not be fetched from Zoho docs.

---

## Exactly how does the HubSpot prospecting agent or Agentforce SDR let a human review before sending, and what are the modes?

### Takeaway
Salesforce has the more explicit HITL controls: a "Review Before Send" setting (called "Require Manual Approval" in the legacy template) with standard or custom-flow criteria, a 1 hour to 14 day review window, and an expiry policy. Approvers are the prospect owner or agent managers, but with "Send as Seller" on, only the record owner can approve. HubSpot's documented flow is a review-and-edit step in the Outreach queue followed by "Start outreach". The KB page fetched does not document an auto-send versus review mode toggle.

### Cited Findings
**HubSpot prospecting agent (Breeze)**
- Setup: plays define an "Audience" of companies to monitor for buying signals. AI settings toggles (CRM data, customer conversation data, files data) must be on, and users need the "Prospecting agent assignment" permission. — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)
- Research inputs: up to the past year of engagement (form submissions, page views, calls, meetings, notes, email opens), plus company intent signals, suggested contacts and when each contact was last contacted. — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)
- Enrollment paths:
  - automated triggers: page viewed, form submitted, days since last engagement more than x, added to list;
  - manual bulk enroll, with a "Show preview" of outreach timing;
  - a Breeze Assistant prompt;
  - workflow actions to enroll or unenroll.
  — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)
- Review flow: Outreach queue > Companies/All tab > pick company > pick contact (suggested/engaged/all) and "Associated play" > review drafts > regenerate one or all > edit and "Save email updates" > "Start outreach". — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)
- Cost: HubSpot Credits are consumed per lead the agent generates outreach for, whether agent-recommended or manually enrolled. Credit actions cannot run in sandboxes, and billing admins can pause credit usage. — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent)

**Salesforce Agentforce Engagement (SDR / Lead Nurturing)**
- Getting prospects to the agent:
  - Engagement Rules in Agentforce Builder;
  - manual "send to agent" by the owning rep (the record owner stays the same);
  - automated actions (reps for their own prospects, managers for team members' prospects);
  - the flow invocable action "Assign Target to SDR".
  — [Salesforce Help: Work with agent](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_work_with.htm&language=en_US&type=5)
- Modes and settings, from search-result snippets of Salesforce Help (the full page was not fetched):
  - "Review Before Send" on or off. The legacy Engagement template calls it "Require Manual Approval".
  - Standard criteria take a review window of 1 hour to 14 days, plus an expiry action of cancel or send anyway.
  - Custom criteria use a pre-built Flow to decide which emails get queued for review.
  - With "Send as Seller" on, drafts omit the AI disclosure and only the record owner can approve.
  — [Salesforce Help: Build Your Lead Nurturing Agent](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_setup_agent_builder.htm&language=en_US&type=5)
- Approvers: the prospect owner, and also users with the Configure Engagement App permission (agent managers). Review happens in the Activity Timeline or the Engagement Control Center. — [Salesforce Help: Work with agent](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_work_with.htm&language=en_US&type=5)
- Earlier Trailhead material described only previewing drafts via the "Draft Agentforce SDR Email" prompt template in Prompt Builder. The test environment cannot send. This is older info, pre-rename. — [Trailhead project (search snippet)](https://trailhead.salesforce.com/content/learn/projects/build-an-agent-to-nurture-leads/configure-and-activate-your-agentforce-sdr-agent)
- Agent behaviour described by a competitor's blog: a welcome email, then a "nudge" after a configurable wait. Once interest is shown, the agent sends the rep's calendar link and CCs the rep. Every email is logged to the Activity Timeline. — [eesel.ai (competitor, updated 2026-09-27)](https://www.eesel.ai/blog/agentforce-sales-development)
- Prerequisites, per the same competitor blog: Sales Engagement, Einstein Activity Capture, Einstein Generative AI, Salesforce Email Productivity, Automated Actions and Data 360, on Enterprise, Performance or Unlimited. The blog quotes pricing of $2 per conversation or Flex Credits at $500 per 100k credits, and up to 20 sales agents per org by default. — [eesel.ai](https://www.eesel.ai/blog/agentforce-sales-development)
- A third-party guide recommends running Manual Approval for about two weeks before letting the agent send unsupervised. This is practitioner advice, not product behaviour. — [nagent.ai (third party)](https://nagent.ai/resources/blog/set-up-ai-agents-for-a-small-b2b-sales-team-without-spam)

**Comparators (non-target, for context)**
- Microsoft Dynamics 365 Sales Development agent: going live starts sending immediately, and send days and hours can be configured. — [Microsoft Learn](https://learn.microsoft.com/dynamics365/sales/sales-dev-agent/launch-live)
- Reply.io "Approval mode": messages wait on a Pending approvals page until approved. — [Reply.io](https://support.reply.io/en/articles/12657681-approval-mode)

**Zoho**
- Zoho's approval process is record-level (lock, approve, reject or delegate). I found no Zoho doc in this pass describing a Zia-drafted email approval queue. Zoho has an "Agent Inbox" article on human approval loops, but it was not fetched. — [Zoho Agent Inbox article (search result only)](https://www.zoho.com/agentinbox/articles/human-approval-loops-ai-email-agents.html)

### Inferences
- The Salesforce model has four knobs: who reviews, which emails need review (all or flow-defined), how long to wait, and what happens on timeout. Together they make a strong template for a "review before send" design. The "send anyway on expiry" option is a notable risk choice.
- HubSpot's model is "review at launch". Once outreach starts, ongoing per-email approval is not documented.

### Gaps
- Whether HubSpot's prospecting agent has a fully autonomous send mode versus a review-required mode, as of Dec 2026, is not documented on the fetched KB page.
- Exact Salesforce logging of approvals (who approved, edits diff) was not confirmed.
- The "Review, Edit, and Approve Agent Emails" Salesforce Help article was referenced but not fetched.

---

## What does the duplicate-management UI look like and what are the common complaints?

### Takeaway
HubSpot has the richest native dedupe UI: a scored pair queue, side-by-side merge with per-property value picks, bulk merge on Data Hub, and a 14-day undo for rejections, but merges are irreversible. Salesforce separates matching rules from duplicate rules (alert, block or report) and only allows manual merge of up to 3 records. Zoho uses unique-field preferences plus a Find & Merge Duplicates tool.

### Cited Findings
**HubSpot**
- Automatic dedupe keys: contacts by email (manual create, form, import), companies by primary domain. Secondary domains are checked only on import. Record ID and up to 10 custom "require unique values" properties are used for manual/import matching. API-created companies, including from third-party sync apps, are not deduped by domain. Unique-value properties are not enforced on forms. — [HubSpot KB: deduplication](https://knowledge.hubspot.com/records/deduplication-of-records)
- Manage Duplicates tool:
  - Location: CRM > Contacts/Companies > three-dot menu, or Data Management > Data Quality > Manage Duplicates.
  - Contact similarity uses name, email, IP country, phone, ZIP and company name. Company similarity uses domain, name, country/region, phone and industry.
  - Scans run as records are created, and daily if none were created.
  - Pairs are shown with a similarity score.
  - Filters: owner, create date, similarity, last activity, discovered date, lifecycle stage.
  — [HubSpot KB: manage duplicates](https://knowledge.hubspot.com/records/manage-duplicate-records)
- Pair review is side-by-side, with per-property value selection and "Merge and review next" or "Reject and review next". Bulk merge uses a criterion (most recent or oldest engagement, created first or last, most recently updated). Rejected pairs can be restored for 14 days. Merges cannot be reverted. — [HubSpot KB: manage duplicates](https://knowledge.hubspot.com/records/manage-duplicate-records)
- Tiers:
  - Pro/Enterprise of any hub: individual review, up to 10,000 pairs shown.
  - Data Hub Pro/Ent: bulk merge, 30k/100k pairs, custom rules (2 per object, up to 9 properties each), and an audit log of auto-merged and rejected items.
  — [HubSpot KB: manage duplicates](https://knowledge.hubspot.com/records/manage-duplicate-records)
- What survives a merge:
  - The primary record's values win, and the secondary fills blanks. The oldest create date is kept. Property history is combined. All activities and associations move over.
  - Contacts: the secondary email becomes an additional email; the furthest lifecycle stage is kept; conversions are summed; the most marketable status is kept; the oldest original source is kept; the most recent legal basis is kept.
  - Companies: the secondary domain becomes a secondary domain.
  - There is no unmerge. The 250 combined-merge limit applies, and merging during a call disconnects it. Merge or Super Admin permission is required.
  — [HubSpot KB: merge records](https://knowledge.hubspot.com/records/merge-records)

**Salesforce**
- Matching rules define a match. Duplicate rules define the action (alert, block or report). Each duplicate rule can use up to 3 matching rules, with up to 5 active matching rules per object (also reported as 5 active duplicate rules per object). These are third-party summaries. — [Plauti](https://www.plauti.com/guides/mastering-salesforce-data/tracking-duplicates-with-salesforce); [usecarly](https://www.usecarly.com/blog/how-to-merge-leads-in-salesforce/)
- Merge is manual, up to 3 records at a time, and needs Delete permission on leads. Leads cannot be merged into contacts. — [xappex](https://www.xappex.com/blog/how-to-merge-leads-in-salesforce/); [usecarly](https://www.usecarly.com/blog/how-to-merge-leads-in-salesforce/)
- Sources conflict on whether the standard lead matching rule matches on email alone. One lists email exact, name fuzzy, company fuzzy and phone normalised. Verify in the org. — [salesforcelwc](https://www.salesforcelwc.com/duplicate-rules-and-matching-rules-in-salesforce-setup-gotchas/) vs [amrmagdy](https://amrmagdy.com/salesforce-duplicate-sellers)
- Reported bypasses: lead conversion creates the Contact and Account without firing duplicate rules. One source also says Quick Create, undelete and merge skip them. — [valintry360](https://valintry360.com/blogs/salesforce-duplicate-management/)
- Importing leads as campaign members is a known duplicate source, and Salesforce has a KB article on preventing it. This is directly relevant to trade-fair list uploads. — [Salesforce Help KB 000387593](https://help.salesforce.com/s/articleView?id=000387593&language=en_US&type=1)

**Zoho**
- Unique-field preferences block duplicates at creation, for example email marked unique. A Find & Merge Duplicates tool merges exact matches automatically or with manual conflict resolution. This is third-party; verify on Zoho KB. — [svennis.eu](https://www.svennis.eu/blog/crm-data-quality-duplicates-and-ownership); [svennis.eu: Zia enrichment & duplicates](https://www.svennis.eu/blog/zia-data-enrichment-duplicates-zoho-crm)

**Complaints**
- HubSpot: merges are irreversible. API- and integration-created companies are not deduped. Forms do not enforce unique properties. Bulk tools are paywalled behind Data Hub. — [HubSpot KB: dedupe](https://knowledge.hubspot.com/records/deduplication-of-records); [HubSpot KB: manage dupes](https://knowledge.hubspot.com/records/manage-duplicate-records)
- Salesforce: native tools warn or block but do not merge in bulk, and lead-to-contact dupes cannot be merged. This drives purchases of third-party tools (Plauti/DupeBlocker and similar). — [Plauti (vendor of a dedupe tool)](https://www.plauti.com/guides/mastering-salesforce-data/tracking-duplicates-with-salesforce)

### Inferences
- After a trade fair, badge scans often lack email or carry personal versus work emails. Email-keyed dedupe (HubSpot) misses those. Fuzzy name+company+phone matching with a human review queue is the pattern all three converge on.
- "No unmerge" in HubSpot and Salesforce makes a pre-merge preview and a field-level survivorship choice important.

### Gaps
- G2/Capterra review-mined complaints were not collected in this pass (budget). The complaint list above is derived from documented limitations, not user reviews.
- Zoho's native dedupe UI was not confirmed from Zoho docs.

---

## How do they handle two owners or a conflict on the same account?

### Takeaway
Only partial evidence was gathered. Salesforce Engagement keeps the human record owner when a prospect is sent to the agent. HubSpot round robin re-rotates already-owned records unless the workflow first branches on owner. Zoho round robin keeps routing to reps on leave. Account Teams, HubSpot team selling and Zoho territories were not verified in this pass.

### Cited Findings
- HubSpot round robin is the "Rotate record to owner" workflow action on Sales/Service Hub Pro or Enterprise. It can rotate only among available users, skipping those set to Away. Adding or removing an owner resets the counts. A naive workflow re-rotates already-owned records, so practitioners branch on "owner is known" first. For the Leads object, "Sync lead owner with contact or company owner" must be turned off, and a fallback user is recommended. — [default.com (third party, 2026)](https://www.default.com/post/hubspot-round-robin); [vantagepoint](https://vantagepoint.io/blog/hs/hubspot-route-repeat-inquiries-existing-owner); [HubSpot Community](https://community.hubspot.com/t5/Tips-Tricks-Best-Practices/Round-Robin-Assignment-of-Leads/m-p/895018)
- HubSpot Starter has no workflows, so native round robin is limited. — [HubSpot Community](https://community.hubspot.com/t/round-robin-lead-assignment/99697)
- When a rep sends a prospect to the Salesforce Engagement agent, the record owner stays the same. Managers can create automated actions for team members' prospects. — [Salesforce Help](https://help.salesforce.com/s/articleView?id=sales.sales_agent_sdr_work_with.htm&language=en_US&type=5)
- Zoho assignment rules (Setup > Automation > Assignment Rules) route by territory, product, language or lead value, and support round robin within a team. A rep on leave who is not removed from the group keeps getting leads. — [crmnewstoday (third party)](https://crmnewstoday.com/zoho-crm-assignment-rules-auto-route-leads/); [svennis.eu](https://www.svennis.eu/blog/crm-data-quality-duplicates-and-ownership)

### Inferences
- The common failure mode across vendors is a returning or known contact being re-assigned to a new rep by a blind rotation. A post-fair tool should check existing ownership by company or domain before rotating, and surface the conflict rather than silently reassigning.

### Gaps
- Salesforce Account Teams and Opportunity Teams (roles, access levels), opportunity splits and Enterprise Territory Management: not fetched.
- HubSpot "Additional owners" / team selling and company-owner versus contact-owner conflicts: not fetched.
- Zoho territory management and co-ownership: not fetched.

---

## How do the remaining post-fair workflow features compare (scoring, sequences, tasks, scheduling, pipeline, dashboards/attribution, audit/GDPR)?

### Takeaway
Limited coverage in this pass. Confirmed items: HubSpot's reply detection advances lead stage; Zia scoring needs about 200 records and its reasons should be validated before wiring to automation; Zoho tiering for Zia is disputed. Most other areas remain gaps.

### Cited Findings
- HubSpot: replying to an email moves a lead to Connected via default automation. — [HubSpot KB](https://knowledge.hubspot.com/object-settings/set-up-lead-pipeline-automation)
- HubSpot merge keeps the "most marketable" marketing status and the most recent legal basis. This is relevant to GDPR consent survival after dedupe. — [HubSpot KB: merge](https://knowledge.hubspot.com/records/merge-records)
- Zoho Zia lead scoring is enabled under Settings > Zia > Recommendation and reportedly needs at least 200 records in the module. Practitioners advise validating Zia's score reasons before wiring scores to workflow, Blueprint or assignment. Edition gating is disputed (Enterprise and up per one source). — [svennis.eu: Zia lead scoring](https://www.svennis.eu/blog/lead-scoring-with-zia-in-zoho-crm); [ohosolutions](https://www.ohosolutions.com/resources/blog/zoho-crm-lead-management.html)
- The Salesforce Engagement agent sends the rep's calendar link once interest is shown. — [eesel.ai](https://www.eesel.ai/blog/agentforce-sales-development)
- HubSpot's prospecting agent consumes credits per lead, and the same Data Hub tier gates the duplicate audit log. — [HubSpot KB](https://knowledge.hubspot.com/prospecting/use-the-prospecting-agent); [HubSpot KB](https://knowledge.hubspot.com/records/manage-duplicate-records)

### Inferences
- For a trade-fair use case, the most transferable patterns found are:
  - activity-driven lead stage moves (HubSpot);
  - a configurable review window with an expiry policy for AI drafts (Salesforce);
  - record locking during approval (Zoho);
  - side-by-side field-level merge with an undo window for rejections (HubSpot).

### Gaps (not researched or not confirmable in this pass; verify before use)
- HubSpot: sequence step types, the unenroll-on-reply and unenroll-on-meeting-booked settings, send limits, and the sequence pause/resume UI. Also predictive and manual lead scoring (fit versus engagement score properties), task queues and overdue reminders, the meetings tool (round-robin and group links, time-zone handling), deal-pipeline required properties per stage, campaign attribution reports, subscription types and "Do not contact"/GDPR delete, and property history.
- Salesforce: Sales Engagement cadences (Cadence Builder steps and branching on reply), Einstein Lead Scoring (top positive and negative factors), Einstein Activity Capture timeline, Path and opportunity stage guidance, campaign influence and ROI, Field History Tracking (20-field default per object; unverified), and Individual object / consent.
- Zoho: Blueprint transitions (before, during and after actions; mandatory fields), Cadences, Zia Mail drafting, Meetings/Bookings, Workflow and Task reminders, Campaign ROI reports, Audit Log, and the GDPR/Data Privacy compliance module.
- G2/Capterra user complaints for all three were not collected.
