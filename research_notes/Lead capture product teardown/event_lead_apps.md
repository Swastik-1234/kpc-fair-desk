# Event lead-retrieval apps: booth-to-follow-up teardown (Cvent LeadCapture, iCapture, Captello, Momencio, Blinq, Popl, Zuant, Swapcard/Brella/vFairs)

Research date: 2026-12-13. About 20 tool calls. Many review sites (G2, Capterra) returned HTTP 403 to automated fetches, so review-complaint coverage is thin and comes mostly from App Store pages. Most findings are from vendor marketing or help pages and are flagged as vendor claims. Older material is dated inline.

## Per-product workflow teardown (capture, qualification, enrichment, dedupe, routing, follow-up, CRM, consent, screens)

### Takeaway
Every product follows the same flow: scan (badge, QR, or card photo), fill a custom qualifier form, add notes, enrich, sync to CRM, then send follow-up. They differ in three places. The first is how card and badge data gets cleaned: AI OCR, human transcription (Captello's "Human AI"), or third-party enrichment (Popl, Blinq, iCapture via ZoomInfo/Apollo). The second is whether the conversation itself is captured (Blinq's AI Notetaker). The third is consent handling (Zuant's consent tokens gate follow-up email).

### Cited Findings

**Cvent LeadCapture (organiser-licensed exhibitor app)**
- Capture: scans attendee badges on the exhibitor's own iPhone or iPad, tied to Cvent OnSite Solutions. Manual entry covers leads without badges. — [App Store](https://apps.apple.com/us/app/id1020425235)
- Qualification: notes, custom qualification questions, and real-time lead rating. — [Cvent product page](https://www.cvent.com/en/lead-capture). The rating is on a 1–5 scale, and older release notes mention filtering by qualification status. — [App Store](https://apps.apple.com/us/app/id1020425235)
- Follow-up: the app sends documents and weblinks (literature) to leads. The latest version can use AI to draft a custom follow-up message. — [App Store](https://apps.apple.com/us/app/id1020425235) (v3.64.1, July; the previous version is dated 07/02/2025)
- Offline: without a connection the app still collects leads and the questionnaire, and syncs on reconnect. — [Skift review of Universal LeadCapture](https://meetings.skift.com/?p=52218) (older review; undated in the fetch, so treat as possibly pre-2024)
- CRM: integrates with Marketo, Eloqua, Salesforce, and Microsoft Dynamics. — [Skift](https://meetings.skift.com/?p=52218). Exhibitors can export leads on demand. — [Cvent](https://www.cvent.com/en/onsite-solutions/lead-capture)
- Web dashboard: LeadCapture links to the Exhibitor Portal, where exhibitors see lead activity, engagement, and performance. — [Cvent](https://www.cvent.com/en/onsite-solutions/lead-capture). A third-party summary of Cvent's docs (not fetched directly; seen in a search snippet) says each exhibitor has an Exhibitor Admin. The admin logs in via the Thank You email, opens View leads, picks fields and file type, and exports. Leads from devices that never synced are missing from the export. — [Luminik blog, 2026](https://www.luminik.io/blog/2026/cvent-lead-capture-icapture-salesforce-hubspot/) (snippet only; page returned 403)
- Learning center exists at [community.cvent.com](https://community.cvent.com/education/learning-centers/product/LeadCapture) (not fetched).

**iCapture (now sold as "Cvent iCapture"; icapture.com/scan-business-cards 301-redirects to cvent.com)**
- The redirect is confirmed: [icapture.com → cvent.com/.../cvent-icapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture). The acquisition date is not stated on the page.
- Capture: badge scanning, photo capture of cards or name tags, manual entry, and attendee-list upload. Claims 150+ supported badge providers (130+ in the FAQ, an internal inconsistency). Says about 60% of events have no badge API or QR. — [Cvent iCapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture)
- Transcription: the current page describes "AI transcription for non-badge events" and does not mention a human review step. — same source. Earlier iCapture marketing, from a search snippet of the old icapture.com page, described a card being transcribed and then checked by two people. — [search result for icapture.com/scan-business-cards](https://www.icapture.com/scan-business-cards) (older, pre-redirect; could not be fetched)
- Enrichment: company and contact data. Contact data comes from the customer's own ZoomInfo subscription and company context from Apollo (name or domain only). A suggested email must be confirmed by the rep and is not stored as verified. — [Cvent iCapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture). Cvent's roadmap board also has an "iCapture ZoomInfo integration" item. — [release.cvent.com](https://release.cvent.com/eventmanagement/board/icapture-zoominfo-integration)
- Routing and follow-up: qualifying answers and notes travel with each lead. Leads are scored and segmented, and priority prospects go into rep queues. Leads route to the CRM or MAP "almost immediately" after a scan, and the page promotes booking meetings at the booth. — [Cvent iCapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture)
- CRM: Salesforce, HubSpot, Marketo "and more." — same source
- Pricing: a HubSpot marketplace snippet shows plans from about $8,000 a year, including business card scanning. — [HubSpot listing](https://ecosystem.hubspot.com/fi/marketplace/apps/icapture) (snippet; may be older)

**Captello (Lead Liaison)**
- Capture: live forms built to marketer specs, business card transcription from a photo, badge scanning, attendee list import for name search, and Kiosk Mode for self-serve. — [App Store](https://apps.apple.com/us/app/captello/id1488760501)
- Offline: works without internet. v12.4.0 (about Dec 2026) added "Force Offline Mode" for weak connections, meeting booking from lead capture, enrichment field highlights, revenue in event activity, and iPhone Duo support. — [App Store](https://apps.apple.com/us/app/captello/id1488760501)
- Card transcription modes:
  - "Pure AI" ML transcription, in Auto mode or Manual (tap Transcribe). The rep can view and confirm or edit the result. Pure AI needs internet. Offline, card images are stored and transcribed on reconnect. — [Lead Liaison help (offline card scanning)](https://intercom.help/leadliaison/en/articles/10548343-how-can-i-scan-business-cards-without-an-internet-connection); [Captello KB Business Card Scanner](https://captello-knowledge-base.help.usepylon.com/articles/8512340412-business-card-scanner)
  - "Human AI" mode: an Internal setting sends cards to the Capture Portal for your own staff to transcribe, and a Workforce setting uses an external workforce. — same sources. Search snippets only; the help article on internal vs. expedited transcription now 404s ([old URL](https://intercom.help/leadliaison/en/articles/4063257-what-is-the-difference-between-internal-and-expedited-transcription)).
  - Captello admits Pure AI is accurate "most of the times" but is affected by things like logos. — same KB
- Capture Portal (web): lets admins access, complete, or delete incomplete card transcriptions and barcode captures. — [Lead Liaison wiki, Event Lead Management](https://leadliaison.atlassian.net/wiki/spaces/LL/pages/18931801/Event+Lead+Management)
- Qualification and follow-up: leads are rated instantly at capture and meetings can be set in-app. "Automatic Nurture" sends leads to the CRM or MAP for distribution, segmentation, and content. — [App Store](https://apps.apple.com/us/app/captello/id1488760501); [G2 features](https://www.g2.com/products/captello/features)
- Gamification: booth leaderboards and instant e-gift-card rewards. — [G2 / search snippet](https://www.g2.com/products/captello/reviews). Also an "Intelligent Scanner" for AI capture. — [ContentGrip](https://www.contentgrip.com/captello-intelligent-scanner/) (not fetched)
- CRM: "any CRM or Marketing Automation platform." Reviewers cite HubSpot and Marketo. — [SourceForge](https://sourceforge.net/software/product/Captello)

**Momencio**
- Badge, business card, and QR capture, plus booth and kiosk modes. Lead qualification and lead distribution. Qualification survey and "smart notes" in the Capture tier. — [Capterra](https://www.capterra.com/p/168197/momencio/) (snippet; 403 on fetch); [HubSpot listing](https://ecosystem.hubspot.com/marketplace/listing/momencio)
- Enrichment is an add-on, "AI EdgeCapture." One credit covers contact plus company. Capture, qualification, and follow-up are not charged per action. — [Momencio pricing](https://www.momencio.com/pricing-new-2026/); [cart](https://www.momencio.com/cart) (snippets)

**Blinq (event lead capture + AI Notetaker)**
- Setup sequence from the help center:
  1. Provision workspace cards from a Team Template. Personal cards save leads as personal contacts that do not reach the campaign or CRM.
  2. Connect the CRM: HubSpot, Salesforce, Dynamics 365, Marketo, GoHighLevel, Zoho, monday.com, Pipedrive; Outlook; others via Zapier.
  3. Create one campaign per event. Leads in the campaign window are auto-tagged.
  4. Optionally add Chili Piper or a booking URL.
  5. Build a Custom Lead Form (product interest, budget, timeline) and map dropdown and checkbox fields to CRM fields.
  6. Train reps.
  7. Capture.
  8. Add AI notes, tags, and qualifiers.
  9. Review under Campaigns.
  — [Blinq setup guide](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)
- Capture: Scan (badge, QR, or card), with enrichment starting immediately. Offline queueing. "Lead capture mode" shows the lead form when someone scans the rep's QR. Event badge-kit API where the organiser allows. Manual entry. Share-back. — same source. Kiosk mode is also listed. — [Blinq buyer's guide](https://blinq.me/blog/how-to-choose-event-lead-capture-software)
- AI Notetaker: records the conversation (phone, Bluetooth mic, or Apple Watch). Transcription runs only after the rep taps Stop. It attaches a transcript, summary, and next steps to the contact and syncs to the CRM. — [setup guide](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide); [AI Notetaker page](https://blinq.me/solutions/ai-notetaker). Supports 99+ languages with auto-detect and says it does not train on conversations. — [Blinq AI Notetaker](https://blinq.me/solutions/ai-notetaker) (via search summary)
- Enrichment: real time from 25+ providers, "up to 95% field coverage," and never overwrites existing CRM data. — [setup guide](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)
- CRM sync is real time, with manual sync at Settings → Integrations → Sync contacts. If a sync fails, leads stay in Blinq for later export. — same source. Can stage leads for review before sync, push to several systems at once, and offers MCP access. — [buyer's guide](https://blinq.me/blog/how-to-choose-event-lead-capture-software)
- The setup guide does not cover lead rating, assignment beyond card ownership, follow-up emails, or consent. — [setup guide](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)

**Popl Teams / Event Lead Capture**
- Capture:
  - Badge scanner: photograph the whole badge, add qualifiers and notes, and AI extracts the fields.
  - Card scanner: photo or camera-roll upload.
  - Lead capture form: the visitor scans the rep's QR and fills the form. Requires the admin to enable Lead Capture Mode.
  - QR scanner for LinkedIn, websites, and digital cards.
  — [Popl getting started](https://support.popl.co/en/articles/11465818-getting-started-with-popl-event-lead-capture)
- Camera OCR works on any badge design with no badge kit or API. — [Popl universal capture](https://popl.co/llms/universal-lead-capture)
- Enrichment: name, email, title, company, personal email (on by default for new teams), web traffic, tech stack, headcount, and revenue estimates. "Enrich with new company" fixes parent-company badges. A Rescan banner appears when the name or company is missing. Failed enrichments retry later that day. CSV List Enrichment is available for pre- and post-event work. — [Popl getting started](https://support.popl.co/en/articles/11465818-getting-started-with-popl-event-lead-capture)
- Offline: badge and card captures are stored locally and enriched on reconnect. The form works offline. — same source
- CRM: an admin connects the CRM, then leads sync automatically. Sync Logs in the dashboard cover native Salesforce, HubSpot, and Outlook integrations. — same source
- Permissions: team admins see all team leads, members see only their own. Event Intelligence (beta) offers "Request Exhibitor List" in a Campaign. — same source
- Tag leads by capture method to compare follow-up results. — [Popl best practices](https://support.popl.co/en/articles/11465902-best-practices-for-popl-teams)
- Popl offers in-person recording only as a beta on Event Lead Capture plans. — [Blinq vs Popl](https://blinq.me/comparison/blinq-vs-popl) (competitor claim)

**Zuant**
- Consent:
  - Privacy statements, optional signature boxes, and consent widgets are dropped into capture forms. — [Zuant Vault & GDPR](https://zuant.com/compliant-lead-capture-app)
  - Consent Tokens: the opted-in token type is stamped on the lead in the Lead Grid. If the visitor does not consent to the "Send Email" token, the Thank You Email is not sent. Custom tokens can be added (for example, phone follow-up). Devices must resync to see new tokens. — [Zuant help: creating consent tokens](https://help.zuant.com/en/articles/9346117-creating-consent-tokens) (search snippet)
  - Consent is stored in Zuant Vault and propagates to all devices. — [TSNN 2019](https://www.tsnn.com/node/992846) (older, 2019)
- Sync and dedupe: "Smart-Sync" does field-level sync and dedupe across all devices, with sync history and audit trails per contact. — [Zuant](https://zuant.com/compliant-lead-capture-app)
- Data protection: data subject request handling, "data evaporation" (time-limited data on devices), and "Zubots" for maintaining data. — same source

**Swapcard (event platform; exhibitor scanning)**
- A rep must be a team member of the exhibitor booth before scanning, or leads don't reach the team's list. — [Swapcard exhibitor guide PDF, ISC 2024](https://em.isc-hpc.com/files/exhibitor_manual/documents/ISC%202024/Swapcard_ENG_LeadCapture.pptx.pdf) (2024)
- Leads board in the Exhibitor Center: export all leads or filter by date or lead type (filters depend on organiser settings). Export to Excel, or to CRM via API. — same source; [Swapcard Exhibitor Lead Center](https://www.swapcard.com/features/exhibitor-center)
- Qualification: custom forms with BANT fields, lead scores, tags, and notes. Quick Scan mode (April 2026) skips the form per scan so reps can qualify later. — [Exhibitor Lead Center](https://www.swapcard.com/features/exhibitor-center); [release notes 2026/4](https://release.swapcard.com/date/2026/4)

**Brella / vFairs**
- The only claims found come from Swapcard's comparison pages. They say Brella needs connectivity for most features, has limited offline QR scanning, and lacks AI scoring and real-time CRM sync. They say vFairs lead capture is primarily onsite and has no AI lead scoring. — [Swapcard vs Brella](https://www.swapcard.com/compare/swapcard-vs-brella); [Swapcard vs vFairs](https://www.swapcard.com/compare/swapcard-vs-vfairs) (competitor marketing, unverified)

### Inferences
- The industry has split three ways:
  - Organiser-licensed badge apps (Cvent LeadCapture, Swapcard, Brella, vFairs) that need the event's badge data and exhibitor-team membership.
  - Exhibitor-owned "universal" apps (iCapture, Captello, Popl, Blinq, Momencio, Zuant) that read any badge via OCR or photo and add enrichment.
  - A newer AI layer: conversation notetakers, AI-drafted follow-ups, and enrichment credits.
- Human verification is fading. Cvent iCapture's current page mentions only AI transcription plus rep-confirmed emails. Captello keeps human transcription as an option (your own staff or an outsourced workforce). Enrichment providers are replacing human checkers.
- The "speed after scan" pitch is CRM sync in near real time (Blinq, iCapture, Popl). Instant visitor-facing emails are explicit only in Zuant (Thank You Email, gated by consent) and Cvent (send documents and links, AI-drafted message).

### Gaps
- Could not fetch Cvent's support.cvent.com articles. Exact LeadCapture screen list, licence/device model, and Salesforce field mapping are not confirmed.
- Momencio, Brella, and vFairs feature docs were not fetched directly. Only snippets or competitor claims are available.
- Leaderboards during the event are confirmed only for Captello (gamification) and Cvent iCapture (rep/team leaderboards). Popl and Blinq show rep performance in campaign dashboards, but no "leaderboard" screen was confirmed.
- No vendor documented routing rules in detail (round-robin, territory). iCapture's "rep queues" and Momencio's "lead distribution" are mentioned without mechanics.

## What does the rep see right after a scan, and what does the manager see during and after?

### Takeaway
Right after a scan the rep almost always lands on a qualifier form pre-filled with the parsed contact. Rating, notes, tags, and an optional voice recording sit there too. Managers get a web campaign or Exhibitor Portal view with the lead list, per-rep captures, and exports. Only iCapture and Captello explicitly advertise live leaderboards.

### Cited Findings
- Cvent: after each scan the rep must complete or cancel a form before going back to the scanner, which an exhibitor review calls cumbersome. — [App Store review](https://apps.apple.com/us/app/id1020425235)
- Popl: the scan is followed by qualifiers and notes, with AI extracting the contact. A Rescan banner appears if the name or company is missing. — [Popl](https://support.popl.co/en/articles/11465818-getting-started-with-popl-event-lead-capture)
- Blinq: enrichment starts on scan. The rep attaches AI notes, tags, and qualifiers. The manager uses the Campaigns dashboard for who captured what, the full lead list, and exports. — [Blinq](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)
- Swapcard Quick Scan skips the form entirely for queue speed. — [Swapcard release](https://release.swapcard.com/date/2026/4)
- Captello: instant rating at the point of capture and in-app meeting booking. Card transcription results can be confirmed or edited by the rep. — [App Store](https://apps.apple.com/us/app/captello/id1488760501); [Captello KB](https://captello-knowledge-base.help.usepylon.com/articles/8512340412-business-card-scanner)
- Manager views:
  - Cvent Exhibitor Portal: lead activity, engagement, and performance. — [Cvent](https://www.cvent.com/en/onsite-solutions/lead-capture)
  - iCapture: per-show, per-booth, and per-rep attribution, with leaderboards. — [Cvent iCapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture)
  - Popl: dashboard with Sync Logs. Admins see all leads. — [Popl](https://support.popl.co/en/articles/11465818-getting-started-with-popl-event-lead-capture)
  - Zuant: Lead Grid with consent stamps. — [Zuant help](https://help.zuant.com/en/articles/9346117-creating-consent-tokens)

### Inferences
- The post-scan form is the main friction point: there is tension between speed (queue) and qualification depth. Swapcard's Quick Scan and the Cvent review complaint both point to it.

### Gaps
- No screenshots or screen-by-screen inventory was obtained for any app. YouTube demo descriptions were not reviewed.

## Which apps verify card data with humans, how fast, and how accurate?

### Takeaway
Only Captello was confirmed (via help-doc snippets) to still offer human transcription: internal staff, or an external "Workforce" with expedited vs. internal options. iCapture historically marketed double human verification, but the current Cvent iCapture page mentions only AI transcription. No vendor publishes turnaround SLAs or measured accuracy that I could find.

### Cited Findings
- Captello "Human AI": Internal (your staff in the Capture Portal) or Workforce (external transcription). — [Lead Liaison help](https://intercom.help/leadliaison/en/articles/10548343-how-can-i-scan-business-cards-without-an-internet-connection); [Captello KB](https://captello-knowledge-base.help.usepylon.com/articles/8512340412-business-card-scanner). A help article titled "difference between internal and expedited transcription" existed but now returns 404. — [old URL](https://intercom.help/leadliaison/en/articles/4063257-what-is-the-difference-between-internal-and-expedited-transcription)
- iCapture (older marketing): a card is transcribed, then verified by two people. — [icapture.com snippet](https://www.icapture.com/scan-business-cards). The current page is AI transcription only, with rep-confirmed suggested emails. — [Cvent iCapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture)
- Accuracy statements are qualitative only: Captello's "accurate most of the times." Blinq claims "up to 95% field coverage" for enrichment, which measures coverage, not accuracy. — [Captello KB](https://captello-knowledge-base.help.usepylon.com/articles/8512340412-business-card-scanner); [Blinq](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)

### Inferences
- "Verification" has moved from human transcription to automated enrichment plus rep confirmation (iCapture email confirmation, Popl Rescan banner, Captello confirm/edit).

### Gaps
- No turnaround times (hours) or accuracy percentages were found for any human verification service. iCapture's support pages and G2 reviews were not reachable (403 or redirect).

## How do they handle the same visitor scanned by two booth staff?

### Takeaway
Explicit dedupe is documented by Blinq (on email), Zuant (field-level across devices), and Popl (upsert against CRM by unique ID). No Cvent, Captello, iCapture, or Swapcard documentation on repeat scans was found.

### Cited Findings
- Blinq deduplicates on email automatically. Contact support if duplicates persist. — [Blinq](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)
- Zuant: "Field level sync and dedupe across all devices," keeping current contact preferences. — [Zuant](https://zuant.com/compliant-lead-capture-app)
- Popl: "automatic deduplication checks" so duplicates are never created, plus upsert logic and unique identifiers to merge with existing CRM records in real time. — [Popl Lead Capture Mode blog](https://popl.co/blogs/all/lead-capture-mode-popl-teams); [Popl dedupe](https://popl.co/llms/real-time-sync-and-deduplication). List-Enrichment leads and badge scans are not treated as duplicates of each other. — [Popl help](https://support.popl.co/en/articles/11465818-getting-started-with-popl-event-lead-capture)

### Inferences
- Dedupe mostly happens at the CRM upsert layer (email as key), not as a "who owns this visitor" rule at the booth. None of the sources describe merging two reps' notes or assigning ownership on a double scan.

### Gaps
- Behaviour when two reps scan the same badge (both records kept? notes merged? first scanner owns?) is undocumented in the sources found for all vendors.

## What metrics do post-event reports include? (plus ROI)

### Takeaway
The reporting pitch is attribution: leads per show, booth, and rep; cost per lead; pipeline influenced; and rep performance. The detailed metric lists in actual report screens were not found.

### Cited Findings
- Blinq: automatic attribution enables cost per lead, pipeline influenced, and rep performance reporting. — [Blinq](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)
- iCapture: each lead is tied to show, booth, and rep. Closed-loop CRM data shows which shows generate pipeline, plus leaderboards. — [Cvent iCapture](https://www.cvent.com/en/event-marketing-management/cvent-icapture)
- Captello: "revenue in event activity" added in v12.4.0, plus insights into lead quality. — [App Store](https://apps.apple.com/us/app/captello/id1488760501); [G2](https://www.g2.com/products/captello/features)
- Popl: tag by capture method to compare follow-up results. — [Popl best practices](https://support.popl.co/en/articles/11465902-best-practices-for-popl-teams)
- Swapcard: export filters by date and lead type. — [Swapcard PDF](https://em.isc-hpc.com/files/exhibitor_manual/documents/ISC%202024/Swapcard_ENG_LeadCapture.pptx.pdf)

### Inferences
- A hot/warm/cold breakdown is implied by rating features (Cvent 1–5, Captello instant rating, Swapcard lead score) but was not confirmed as a named report.

### Gaps
- No vendor report template (for example, leads by rating, by hour, by rep) was retrieved.

## Pricing models (high level)

### Takeaway
Pricing is either per event or per device (organiser badge apps), annual seat or platform plans (iCapture, Blinq, Momencio), or usage and credit based (Popl, Momencio enrichment).

### Cited Findings
- Blinq: $500 per event plus Business seats, or $4,999 a year for unlimited events and 25 Business seats. Unlimited capture and enrichment. — [Blinq buyer's guide](https://blinq.me/blog/how-to-choose-event-lead-capture-software). Published organiser badge-scanner order forms run $350–$705 per device per show. — same source (Blinq claim)
- Popl Event Lead Capture: usage-based, built around Enrichment Credits. — [Popl support](https://support.popl.co/en/articles/12634828-popl-event-lead-capture-what-s-in-it-for-your-team) (snippet)
- iCapture: about $8,000 a year and up, including card scanning. — [HubSpot listing](https://ecosystem.hubspot.com/fi/marketplace/apps/icapture) (snippet, possibly older)
- Momencio: sources conflict.
  - Capterra lists Capture $100, Engage $130, and Amaze $170 per user per month. — [Capterra pricing](https://www.capterra.com/p/168197/momencio/pricing/)
  - Momencio's own page shows a $300 single-event plan with 3 reassignable seats. AI EdgeCapture is a per-seat add-on with a 5-seat minimum. — [Momencio pricing](https://www.momencio.com/pricing-new-2026/)
  - The HubSpot listing shows $50 a month. — [HubSpot](https://ecosystem.hubspot.com/marketplace/listing/momencio)
- Cvent LeadCapture: free app download. Licensing comes through the organiser. Price not found. — [App Store](https://apps.apple.com/us/app/id1020425235)

### Gaps
- No pricing found for Captello, Zuant, Cvent LeadCapture licences, Swapcard, Brella, or vFairs lead retrieval.

## Top complaints from reviews

### Takeaway
G2 and Capterra pages blocked automated access, so review evidence is thin. The App Store and adjacent-tool reviews point to post-scan form friction, offline and app downtime at the show, and enrichment delays.

### Cited Findings
- Cvent LeadCapture (4.5★, 414 ratings): each scan forces a complete-or-cancel form, and getting back to the scanner takes several taps. Users want to add notes before scanning. — [App Store](https://apps.apple.com/us/app/id1020425235)
- Captello (4.5★, 455 ratings): the only negative visible review (Nov 2021) cites the iPad app freezing and being unable to scan at a show, which the developer says was fixed. — [App Store](https://apps.apple.com/us/app/captello/id1488760501) (older review)
- Adjacent category signals:
  - Mobly users report contacts vanishing and enrichment delays. — [G2 Mobly](https://g2.com/products/mobly/reviews?page=9)
  - A Fetch Leads reviewer reports the app being down for the first 2 hours of a show. — [App Store Fetch Leads](https://apps.apple.com/us/app/fetch-leads/id6472296338)
  - A Boomset reviewer asks for a way to add leads without a badge. — [AppsHunter](https://appshunter.io/ios/app/boomset-lead-retrieval-app/id881334947/reviews)
- Popl: 4.2★ from 25 reviews on the HubSpot marketplace. — [HubSpot listing](https://ecosystem.hubspot.com/marketplace/listing/popl-387206)

### Gaps
- No G2 or Capterra complaint themes were obtained for iCapture, Popl, Blinq, Momencio, Zuant, Swapcard, Brella, or vFairs (403 on fetch). A manual browser pass on G2 or Capterra is needed.
