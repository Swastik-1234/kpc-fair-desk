# Business-card scanners and trade-show lead-retrieval apps: how they work and where they fall short (as of Dec 2026)

Scope note: Research was done on 2026-12-10 with web search and fetches of vendor pages, help centers, app-store listings and review aggregators. Many details come from vendor marketing and are labelled as such. No Reddit threads came up in searches. Where a source is older than 2025 it is flagged.

## 1. Capture flow (photo, badge QR/NFC, manual), offline support, team/multi-device sharing

### Takeaway
The products split into two families. **Card scanners** (CamCard, ABBYY, Zoho Card Scanner, HubSpot, Covve, Haystack) work from a phone photo and are built for one user. **Event lead-retrieval apps** (Cvent LeadCapture/iCapture, Captello, Zuant, Momencio, Bizzabo, Swapcard, Blinq, Popl, organizer apps) mainly scan badge QR codes, with card photo as a fallback. They are built around an "event" or "campaign" that a team shares. Offline capture with sync later is standard in the event apps and patchy or undocumented in the card scanners.

### Cited Findings
- **HubSpot**: In the mobile app you tap Create, then "Scan card or QR code". You photograph the card, drag four corner points to outline its edges, review the detected properties, edit them and save. One card at a time ("Scan another card"). Needs Android or iOS 16+, and it does not run on iPads. HubSpot lists it as available on all plans. — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app)
- **Zoho Card Scanner**: Saves to Zoho CRM Leads or Contacts. Scanned text is kept in a local database on the device, but the FAQ does not say whether it works offline. There is no limit on stored cards. — [Zoho FAQ](https://help.zoho.com/portal/en/kb/crm/faqs/card-scanner-app/articles/faqs-on-card-scanner-app)
- **CamCard for Salesforce**: Can scan offline and auto-save to Salesforce when the phone reconnects. — [App Store listing via search](https://apps.apple.com/us/app/id1094124803)
- **CamCard (consumer)**: Has a "Secretary Scan Mode" for delegated scanning. Contacts are shared by QR code, SMS, email or link. The App Store page describes no team plan. — [App Store](https://apps.apple.com/us/app/-/id349447615)
- **Cvent LeadCapture**: Scans badges or business cards. Offline it shows a warning but still collects leads and lets you fill the questionnaire, then syncs on reconnect. The review describing this covers the older "Universal LeadCapture", so the date is uncertain. — [Cvent](https://www.cvent.com/en/event-marketing-management/lead-capture); [Skift review](https://meetings.skift.com/?p=52218)
- **iCapture** (now a Cvent product, per a competitor): Scans badges "even offline". Offers a business-card transcription service. — [Capterra](https://www.capterra.com/p/128026/iCapture/); [Wave Connect comparison (competitor)](https://shop.wavecnct.com/blogs/news/wave-vs-icapture)
- **Zuant**: Works online or offline. Leads are saved locally and synced to Zuant Cloud. — [Capterra](https://www.capterra.com/p/144281/Zuant/); [G2](https://g2.com/products/zuant-zuant/discuss)
- **Captello "Intelligent Scanner"**: One AI scanner for badges, QR codes, business cards and LinkedIn profiles. Launched with a press release in 2026. — [ContentGrip](https://www.contentgrip.com/captello-intelligent-scanner/); [TechIntelPro](https://techintelpro.com/news/marketing/crm/captello-launches-ai-powered-intelligent-scanner-for-event-lead-capture)
- **Momencio**: Card scanner works offline. — [momencio.com (vendor)](https://www.momencio.com/how-ai-is-changing-lead-capture-at-trade-shows/)
- **Blinq**: Tap Scan and point the camera at any badge, QR code or business card. Each event is a "Campaign" whose dashboard shows who captured what. — [Blinq setup guide](https://support.blinq.me/en/articles/76263-event-lead-capture-setup-guide)
- **Bizzabo**: Sponsors scan attendee QR codes in the event app or use the Klik SmartBadge (NFC tap-to-connect). — [Bizzabo](https://www.bizzabo.com/event-management-software/lead-capture-app)
- **Swapcard**: Leads come from badge scans plus chats, meetings and profile visits, and land in a shared Exhibitor Center where they can be assigned to team members. — [Swapcard](https://www.swapcard.com/features/exhibitor-sponsor-tools)
- **vFairs**: Scans QR codes on phones or tablets, with notes and qualification on the spot. — [vFairs blog](https://www.vfairs.com/?p=38336)
- **Organizer apps (RX Lead Manager, formerly Emperia)**: Scans the QR code on the visitor badge, works offline, and needs a company access code from the Exhibitor Hub. — [RX guide PDF](https://rxglobal.com/sites/default/files/2025-01/How%20to%20use%20Lead%20Manager%20App%20exhibitor%20guide.pdf)
- **ITMA "Quick Scan"**: Scans several badge QR codes in a row without typing details. — [ITMA](https://itma.com/exhibitors/lead-scanning)
- **Salesforce native (Vision-e Scan)**: A managed package that captures paper cards, NFC cards, QR codes and badges. Its AI can be switched off for companies whose policy restricts AI. — [SalesforceBen](https://www.salesforceben.com/increase-your-salesforce-lead-generation-at-in-person-events/)
- **India**: An "Elecrama 2020" App Store app scans visitor QR badges. It is dated and its maintenance status is unknown. Intelegain's ReachMe Plus was used by ESC India at INDIASOFT to scan business cards and export them to CRM without scanner hardware. — [Elecrama app](https://apps.apple.com/cz/app/elecrama-2020/id1494658183); [Intelegain](https://www.intelegain.com/products/reachme/)

### Inferences
- Badge-QR capture only works when the organizer issues machine-readable badges and sells or licenses an exhibitor app. Indian engineering fairs (IMTEX, ELECRAMA, Pragati Maidan/Bharat Mandapam shows) have inconsistent or one-off organizer apps. For a Rajkot SME, the paper card plus a handwritten note is still the real input.
- No card scanner we found has a documented "batch" flow for photographing about 300 cards from a shoebox after the event. They all assume one card at a time, captured live.

### Gaps
- No official documentation found for the IMTEX (IMTMA) exhibitor lead-scan app, or for whether Bharat Mandapam fairs use QR badges.
- Offline support for HubSpot, Zoho, Covve and Haystack scanners is not documented.
- Brella's scanning mechanics: nothing found.

## 2. Extraction method (OCR vs ML vs LLM/VLM), human verification, languages incl. Indian scripts

### Takeaway
Sansan/Eight is the clear human-in-the-loop model: AI pre-reads the card, the image is split, two or more operators double-key each piece, mismatches are re-checked, and an AI pass follows. Sansan states openly that generative AI alone "fills in blanks" and cannot reach the accuracy it needs. Everyone else is ML/OCR, now marketed as "AI", with optional or legacy human transcription (CamCard historically, iCapture, Captello). **No product we found claims support for Hindi, Gujarati or Tamil card recognition.**

### Cited Findings
- **Sansan**: AI recognizes card sections, then human data entry follows. Two or more operators input the same image until their results match. After the pieces of a card are aggregated, deep-learning AI improves accuracy further. Claims 99.9% "when satisfying conditions set by Sansan". Uses "several thousand operators in Japan and overseas". — [Sansan IR](https://ir.corp-sansan.com/en/ir/management/businessinformation_2.html); [Sansan features](https://www.sansan.com/en/features/)
- **Sansan (current)**: Describes a process that "combines machine learning-powered AI preceding generative AI, rules, and humans", with proprietary models "Viola" and "Cello". Says generative AI "tends to fill in blanks and omissions" and cannot alone hit the accuracy needed. — [Sansan IR, operations](https://ir.corp-sansan.com/en/ir/management/businessinformation_3.html)
- **Sansan (2019)**: Two operators check the OCR output, and a third person re-checks when the two disagree. This is from 2019, and the process has likely evolved. — [ITmedia 2019](https://www.itmedia.co.jp/news/article/1906/17/1190617042/)
- **Eight** (Sansan's free app for individuals) uses the same AI plus human formula. Eight launched in India in Nov 2017; current India status is unknown. — [Sansan Help](https://jp-help.sansan.com/hc/zh-cn/articles/360004422173); [YourStory 2017](https://yourstory.com/2017/11/sansan-ai-app-eight-in-india)
- **CamCard**: Claims "99.99% accurate" AI recognition and "expanded recognition for global languages". Language counts differ by source: 16 on the App Store, 17 in Computerworld and UPDF. Capterra's list has no Indic script. An App Store listing says human proofreading is available "if needed"; the US listing fetched now doesn't mention it. — [App Store](https://apps.apple.com/us/app/-/id349447615); [Computerworld](https://www.computerworld.com/article/1504063/review-4-business-card-scanning-apps-for-android-and-ios.html); [Capterra IN](https://www.capterra.in/software/193403/camcard)
- **INTSIG's separate TextIn OCR product** lists Hindi. This does not mean CamCard supports Hindi. — [G2 TextIn](https://g2.com/products/textin/reviews/textin-review-4311629)
- **ABBYY Business Card Reader**: 25 languages. The Android app reached end of life on 18 Sep 2023. The iOS app is "still shipping, supported", with "functional adjustments". — [ABBYY EOL](https://support.abbyy.com/hc/en-us/articles/20436653789843-Mobile-Apps-EOL-Announcement); [ABBYY product page](https://pdf.abbyy.com/products/mobile/business-card-reader)
- **Zoho Card Scanner**: The product page claims 17 languages; the App Store lists 14, Latin, Cyrillic and Chinese among them. A community thread reports OCR weakness on Latin-2 characters and European addresses. — [Zoho](https://www.zoho.com/crm/leadsapp.html); [App Store](https://apps.apple.com/au/app/card-scanner/id588799392); [Zoho community](https://help.zoho.com/portal/ja/community/topic/zoho-card-scanner-mobile-app-ocr-weakness-on-latin-2-special-characters-and-problems-reading-european-styled-addresses?page=3)
- **HubSpot**: AI maps card text to HubSpot properties, with a vendor-claimed 98% correct mapping. — [HubSpot blog](https://blog.hubspot.com/customers/use-ai)
- **Covve**: Self-described as "AI-powered". Language count varies by listing: 30+, 40+, 50+ and 60+. — [App Store](https://apps.apple.com/us/app/id1459654107); [TrustRadius](https://www.trustradius.com/products/card-scanner-by-covve/reviews)
- **Haystack**: "Built-in AI scanner", claimed to handle "all languages", with 25+ per a third-party review. — [App Store](https://apps.apple.com/app/id920294144); [PositionIsEverything](https://www.positioniseverything.net/tools/haystack/)
- **Momencio OCR**: Latin scripts plus Chinese, Japanese, Korean, Arabic and Cyrillic. No Indic scripts. — [momencio (vendor)](https://www.momencio.com/how-ai-is-changing-lead-capture-at-trade-shows/)
- **Captello**: "Take a picture... we'll transcribe it for you." The 2026 scanner is AI-based. — [Captello doc](https://leadliaison.atlassian.net/wiki/spaces/LL/pages/18931801)
- **Enrichment layer (Blinq, Popl, Captello, Momencio)**: After capture, AI fills in missing email, phone, LinkedIn and company data. Blinq claims a "waterfall of 25+ data providers" (vendor claim). — [Blinq HubSpot listing](https://ecosystem.hubspot.com/marketplace/listing/blinq); [Blinq vs Popl (vendor)](https://blinq.me/comparison/blinq-vs-popl); [Popl HubSpot listing](https://ecosystem.hubspot.com/marketplace/apps/popl-387206)

### Inferences
- Indian B2B cards are mostly English. Hindi or Gujarati on the reverse side, firm names with Indic transliteration, multiple mobile numbers, GSTIN, and "Plot No./GIDC/Aji Industrial Area" addresses are not handled specifically by any vendor. A VLM-based extractor with per-field confidence and human review would close a real gap.
- Sansan's own point that "LLMs fill in blanks" warns against trusting VLM output without verification. A design that routes low-confidence fields to a human mirrors Sansan's model at hackathon scale.
- Western enrichment waterfalls (Apollo- or ZoomInfo-style) have weak coverage of small Indian manufacturers. Inferred, not verified.

### Gaps
- No vendor claim found for Hindi, Gujarati or Tamil card OCR in any listed product.
- No independent accuracy benchmark from 2025–26 across scanners. The Computerworld comparison is older.
- Salesforce has no official Einstein-branded card scanner that we could find. It relies on AppExchange apps (CamCard, Vision-e, FlexScan, Blackthorn).

## 3. Duplicate detection/merge, especially across multiple salespeople

### Takeaway
Dedup is shallow and almost always keyed on **email address** at CRM-save time (Zoho, CamCard for HubSpot). Cards with no email, or the same person scanned by two reps, are not handled well. Event apps largely push dedup to the downstream CRM.

### Cited Findings
- **Zoho**: Email is the default unique field. If a matching lead or contact exists, the app prompts a merge on save. Existing duplicates are cleaned up later with the CRM's Find & Merge and Deduplication tools. — [Zoho FAQ](https://help.zoho.com/portal/en/kb/crm/faqs/card-scanner-app/articles/faqs-on-card-scanner-app)
- **Zoho user report**: The scanner creates duplicate *Accounts* (companies); users asked to pick an existing company instead. — [Zoho community](https://help.zoho.com/portal/ja/community/topic/card-scanner-app-creating-duplicate-accounts)
- **HubSpot**: The KB doesn't describe dedup for scanned cards. A 2022 community thread says the scanner only imports *new* contacts (dated). Device contacts without email "cannot be deduplicated". — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app); [HubSpot community](https://community.hubspot.com/t/capturing-current-contacts-using-business-card-scanner/62834.md)
- **CamCard Business for HubSpot**: Matches existing HubSpot contacts by email. — [HubSpot marketplace](https://ecosystem.hubspot.com/marketplace/listing/ccb-crm)
- **Blinq**: A July 2026 reviewer said only contacts already in HubSpot were syncing, which suggests sync and match logic is still fragile. — [Blinq HubSpot listing](https://ecosystem.hubspot.com/marketplace/listing/blinq)
- **Event apps**: For badge-scan tools, "post-event deduplication and normalization may still be required in downstream systems" (third-party review, not iCapture docs). — [Capterra/aggregator via search](https://www.capterra.com/p/128026/iCapture/)

### Inferences
- With 4 reps and 300 cards, the same buyer will often hand cards to two reps, or the same company will send several people. No tool found does fuzzy person or company matching on phone number, name plus company, or domain, then resolves conflicts between reps and picks one owner. This is a clear opening.

### Gaps
- No documented cross-rep dedup or ownership-conflict logic found for Cvent, Swapcard, Captello, Popl or Blinq.

## 4. Notes, qualification questions, lead scoring/rating, custom qualifiers

### Takeaway
Event apps all support custom qualifier forms, ratings and notes. Card scanners offer at most free-text notes and tags. AI voice-note capture and summarization (Blinq, CamCard, Popl) is the 2025–26 trend. Nobody documents reading a rep's *handwritten scribble on the card*.

### Cited Findings
- **Cvent LeadCapture**: Custom qualification questions; leads rated 1–5. "Hot/warm/cold" appears only in a third-party guide. — [Cvent](https://www.cvent.com/en/event-marketing-management/lead-capture); [App Store](https://apps.apple.com/us/app/id1020425235)
- **iCapture**: Qualifying questions with skip logic (competitor source). — [Wave Connect](https://shop.wavecnct.com/blogs/news/wave-vs-icapture)
- **Captello**: Rule-based automation for "lead qualification, distribution, follow-up" and lead scoring. — [Captello doc](https://leadliaison.atlassian.net/wiki/spaces/LL/pages/18931801); [G2](https://g2.com/products/captello-lead-capture-software/features)
- **Swapcard**: Notes, scoring, tags, and assignment to team members. A G2 reviewer asked for photo attachments in notes. — [Swapcard](https://www.swapcard.com/features/exhibitor-sponsor-tools); [G2](https://g2.com/products/swapcard/reviews?page=4)
- **Bizzabo**: Custom qualification questions, lead scoring, notes, CSV export. — [Bizzabo](https://www.bizzabo.com/event-management-software/lead-capture-app)
- **Blinq AI Notetaker**: Records the conversation or a voice note afterwards, then transcribes, summarizes and attaches "follow-up actions" to the contact in HubSpot. — [Blinq](https://blinq.me/solutions/ai-notetaker); [Blinq HubSpot listing](https://ecosystem.hubspot.com/marketplace/listing/blinq)
- **CamCard**: Notes and tags. New AI voice transcription with summaries, plus AI "business insights" (company overview, conversation starters). — [App Store](https://apps.apple.com/us/app/-/id349447615)
- **Momencio**: Rate engagement level and track interactions. — [momencio (vendor)](https://www.momencio.com/?p=963)

### Inferences
- Indian reps write things like "needs 500 pcs flange, wants quote by Fri, knows our Rajkot dealer" on the back of the card or in a diary. Turning those notes into structured qualification (product, quantity, urgency, promised action) is unaddressed. Existing tools ask reps to fill forms at the booth, which they skip when busy.

### Gaps
- No product found that OCRs handwritten notes on the card itself, or maps free-text notes to a commitment ("promised quote by X date").

## 5. Owner assignment, follow-up automation, approval step before sending

### Takeaway
Follow-up is either (a) "push to CRM and let the CRM's sequences do it" (HubSpot, Zoho, Blinq, Popl), or (b) an instant templated "thanks for visiting + collateral" email or microsite (Momencio, Captello, Zuant, Cvent). Owner assignment exists in event platforms (Swapcard assign, Zuant auto-distribution emails to reps). **No product documents a human-approval gate where a manager reviews AI-drafted, personalized follow-ups before they go out.** None tracks whether the rep actually kept the promise made at the booth.

### Cited Findings
- **Zuant Lead Follow-up (2020)**: Leads flow into "Marketpoint". Reps are assigned event leads and get auto-distributed notification emails with lead details. Urgent leads can be emailed straight from the app. — [DestinationCRM](https://www.destinationcrm.com/Articles/ReadArticle.aspx?ArticleID=139706); [GetApp](https://www.getapp.co.uk/software/111309/zuant)
- **Momencio**: Instantly sends follow-up emails with per-lead landing pages or microsites of curated collateral. — [momencio (vendor)](https://www.momencio.com/?p=963)
- **Captello**: Rules for distribution and follow-up; SMS and email follow-ups; meeting scheduling. — [Captello doc](https://leadliaison.atlassian.net/wiki/spaces/LL/pages/18931801)
- **Cvent**: "Collect, qualify, and follow up with leads"; export or CRM integration. — [Cvent](https://www.cvent.com/en/event-marketing-management/lead-capture)
- **Blinq**: Follow-up sequences run in the CRM or email tool via integrations or Zapier (per competitor Popl). Blinq says it can draft follow-ups through an MCP integration with AI assistants such as Claude. — [Popl vs Blinq (competitor)](https://popl.co/pages/popl-vs-blinq); [Blinq](https://blinq.me/solutions/ai-notetaker)
- **Popl**: Auto-sync toggle pushes leads to HubSpot instantly; sync logic can vary by team group. — [Popl HubSpot listing](https://ecosystem.hubspot.com/marketplace/apps/popl-387206)
- **HubSpot scanner KB**: No owner, task or sequence step in the scan flow. — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app)
- **Momencio blog**: "80% of trade show leads never receive follow-up". This is a vendor statistic with no primary source. — [momencio](https://www.momencio.com/how-ai-is-changing-lead-capture-at-trade-shows/)

### Inferences
- Instant generic blasts are the norm. They produce the "generic email" problem and skip the rep's specific promise. A pipeline of draft → owner approves → send on time (WhatsApp or email) → escalate if overdue would be new.

### Gaps
- No vendor documentation found for approval workflows or SLA/overdue escalation on event leads.

## 6. Integrations (CRM, Google Sheets, WhatsApp)

### Takeaway
Integrations focus on Salesforce, HubSpot, Dynamics and Zoho, with CSV/Excel export and Zapier as the fallback. **No documented native WhatsApp follow-up** in any product reviewed, although WhatsApp is the main B2B channel in India.

### Cited Findings
- **CamCard**: Salesforce and "other major CRMs" on Premium; Google and Outlook sync. — [App Store](https://apps.apple.com/us/app/-/id349447615)
- **Zoho Card Scanner**: Zoho CRM, Salesforce, Google. — [App Store via search](https://apps.apple.com/app/id588799392)
- **Haystack**: Salesforce, Dynamics, HubSpot. — [PositionIsEverything](https://www.positioniseverything.net/tools/haystack/)
- **Swapcard**: Real-time export to Excel, or to CRM via API. — [Swapcard](https://www.swapcard.com/features/exhibitor-sponsor-tools)
- **Bizzabo**: CSV export. — [Bizzabo](https://www.bizzabo.com/event-management-software/lead-capture-app)
- **Blinq, Popl, Momencio, iCapture**: HubSpot marketplace apps. — [Blinq](https://ecosystem.hubspot.com/marketplace/listing/blinq); [Popl](https://ecosystem.hubspot.com/marketplace/apps/popl-387206); [Momencio](https://ecosystem.hubspot.com/marketplace/listing/momencio); [iCapture](https://ecosystem.hubspot.com/marketplace/apps/icapture)

### Inferences
- An Indian SME with 4 reps probably has no CRM, or uses Excel, Google Sheets, Tally or IndiaMART LMS. CRM-first tools assume infrastructure that isn't there.

### Gaps
- Searches did not confirm any WhatsApp Business API integration for the listed tools. Absence is not proof.

## 7. Pricing at a glance, plus comparison table

### Takeaway
Card scanners cost about USD 0–10 per user per month. Event lead-retrieval tools cost about USD 50–80+ per user per month or are custom or annual quotes. Organizer-sold badge-scan licences are priced per event.

### Cited Findings
- **CamCard**: Premium $9.99/mo or $49.99/yr, regional variation. — [Search summary of App Store](https://apps.apple.com/gb/app/id349447615); [App Store US](https://apps.apple.com/us/app/-/id349447615)
- **Covve**: Conflicting figures: $120/yr per user (Software Advice), $59.99/yr (older), and $2.99 for 50 cards. — [Software Advice](https://www.softwareadvice.com/data-extraction/covve-scan-profile/); [TrustRadius](https://www.trustradius.com/products/card-scanner-by-covve/reviews)
- **Haystack**: Free personal tier including AI scans; teams about $7.95/user/mo. — [PositionIsEverything](https://www.positioniseverything.net/tools/haystack/)
- **Blinq**: Business $4.99 per card per month. **Popl**: Pro $6.49/mo. Enrichment and badge scanning need higher tiers. — [Blinq listing](https://ecosystem.hubspot.com/marketplace/listing/blinq); [Popl listing](https://ecosystem.hubspot.com/marketplace/apps/popl-387206)
- **iCapture**: $79/user/mo per directories; possibly custom annual quotes now under Cvent. — [Capterra pricing](https://www.capterra.com/p/128026/iCapture/pricing/); [Wave Connect](https://shop.wavecnct.com/blogs/news/wave-vs-icapture)
- **Momencio**: $50/mo Capture plan (HubSpot listing) vs "from $300" (Slashdot). — [HubSpot listing](https://ecosystem.hubspot.com/marketplace/listing/momencio); [Slashdot](https://slashdot.org/software/p/momencio)
- **HubSpot scanner**: Included on all plans, free CRM included. **Zoho**: All Zoho CRM editions. — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app); [Zoho FAQ](https://help.zoho.com/portal/en/kb/crm/faqs/card-scanner-app/articles/faqs-on-card-scanner-app)

### Comparison table
(V = vendor claim; ? = not found or undocumented)

| Product | Capture | Extraction / human check | Indic scripts | Offline | Dedup | Qualify / notes | Follow-up / approval | Integrations | Price |
|---|---|---|---|---|---|---|---|---|---|
| Sansan / Eight | Scanner, phone photo | AI + double human keying + AI; 99.9% (V) | ? | ? | Company-wide contact DB | Tags | No auto follow-up; no approval | Sansan, CRMs | Enterprise quote / Eight free |
| CamCard (INTSIG) | Photo, one at a time | AI OCR, 99.99% (V); human proofreading "if needed" (older listing) | Not claimed (16–17 langs) | Yes (SF app) | Email match (HubSpot app) | Notes, tags, AI voice notes | None | Salesforce, HubSpot, Google, Outlook (Premium) | $9.99/mo, $49.99/yr |
| ABBYY BCR | Photo | Classic OCR, 25 langs | Not claimed | On-device | ? | ? | None | Contacts | Android EOL Sep 2023 |
| Zoho Card Scanner | Photo | OCR, 14–17 langs | Not claimed | Local DB (unclear) | Email key, merge prompt | ? | Via Zoho CRM | Zoho, Salesforce, Google | In Zoho CRM |
| HubSpot | Photo, corner crop | AI field mapping, 98% (V) | ? | ? | Unclear; no-email = no dedup | ? | Via HubSpot sequences | HubSpot | All plans |
| Salesforce | Via AppExchange (Vision-e, CamCard, FlexScan) | Varies; AI can be toggled off | ? | CamCard yes | ? | ? | Via SF | SF | Varies |
| Covve | Photo | AI, 30–60+ langs (V) | ? | ? | ? | Notes | None | CRM export | ~$60–120/yr |
| Haystack | Photo + digital card | AI, "all languages" (V) | ? | ? | ? | ? | ? | SF, Dynamics, HubSpot | Free / $7.95 |
| Blinq | Badge, QR, card, NFC | AI + enrichment waterfall (V) | ? | ? | Fragile per review | AI Notetaker, voice summaries | CRM / Zapier sequences; MCP drafting | HubSpot etc. | $4.99/card/mo |
| Popl | Badge, card (higher tier) | AI + enrichment | ? | ? | ? | Notes | CRM auto-sync | HubSpot etc. | $6.49/mo+ |
| Cvent LeadCapture / iCapture | Badge, card | Scan + transcription service | ? | Yes | Downstream CRM | Custom Qs, 1–5 rating, skip logic | Export / CRM | CRM, MAP | ~$79/user/mo or quote |
| Captello | Badge, QR, card, LinkedIn | AI scanner + enrichment | ? | ? | ? | Rules, scoring | Rules-based email/SMS | CRM, MAP | ? |
| Zuant | Badge, card, forms | ? | ? | Yes | ? | Forms | Rep assignment emails, instant email | CRM | ? |
| Momencio | Badge, card | OCR (Latin, CJK, Arabic, Cyrillic) + enrichment | No Indic | Yes | ? | Rating | Instant microsite email | HubSpot | $50–300 |
| Swapcard / Bizzabo / vFairs / Brella | Badge QR, NFC (Bizzabo) | N/A (registration data) | N/A | ? | Platform-side | Notes, scoring, tags | Export | Excel / CRM API | Organizer-bundled |
| Organizer apps (RX, ELECRAMA 2020, ReachMe) | Badge QR, card | Registration data / OCR | ? | RX yes | ? | Notes | Export | CSV | Per event |

### Gaps
- Sansan, Captello and Zuant pricing not found. No public price for Indian organizer lead-retrieval licences.

## 8. Known weaknesses from user reviews

### Takeaway
Recurring complaints are OCR misreads (especially of email and URL fields, and non-Latin or unusual layouts), aggressive monetization and scan caps (CamCard), duplicate companies (Zoho), fragile CRM sync (Blinq), and dedup pushed to the CRM. Independent evidence that follow-ups never get sent is thin; the one statistic found is from a vendor.

### Cited Findings
- **CamCard**: Reviewers report accuracy getting worse on clear text, pop-ups, scan limits and upsells, and slow saves and edits. — [App Store](https://apps.apple.com/us/app/-/id349447615)
- **CamCard**: Moved from paid app to subscription; paying users angry; ads even for subscribers; scan cap forces subscription; poor OCR means retyping. — [JustUseApp](https://justuseapp.com/en/app/349447615/camcard-business-card-scanner/reviews); [App Store GB](https://apps.apple.com/gb/app/id349447615)
- **CamCard**: "Inconsistent accuracy, especially when scanning many cards at once." Computerworld found errors on German cards, missed Simplified Chinese characters, and struggles with email and URL fields (older review). — [App Store](https://apps.apple.com/gb/app/id349447615); [Computerworld](https://www.computerworld.com/article/1504063/review-4-business-card-scanning-apps-for-android-and-ios.html)
- **Zoho**: OCR weakness on Latin-2 characters and European addresses; duplicate Accounts created. — [Zoho community (OCR)](https://help.zoho.com/portal/ja/community/topic/zoho-card-scanner-mobile-app-ocr-weakness-on-latin-2-special-characters-and-problems-reading-european-styled-addresses?page=3); [Zoho community (dupes)](https://help.zoho.com/portal/ja/community/topic/card-scanner-app-creating-duplicate-accounts)
- **Blinq**: Only existing HubSpot contacts were syncing (Jul 2026 review). — [HubSpot marketplace](https://ecosystem.hubspot.com/marketplace/listing/blinq)
- **Cvent**: Offline mode works "with some limitations". — [Skift](https://meetings.skift.com/?p=52218)
- **Event apps generally**: Limited offline mode or device management causes friction for large teams; dedup is needed downstream. — [Capterra iCapture](https://www.capterra.com/p/128026/iCapture/)
- **Swapcard**: Users want photo attachments in notes. — [G2](https://g2.com/products/swapcard/reviews?page=4)

### Inferences
- For the hackathon pitch, the gap is not capture, which is commoditized. It is what happens after capture: reconciling 4 reps' piles, turning scribbles into commitments, assigning one owner, drafting specific (not generic) WhatsApp and email follow-ups, getting a human to approve them, and chasing the ones that are overdue. Existing tools stop at "synced to CRM" or "sent generic thank-you".

### Gaps
- No Reddit threads surfaced. No G2 or Capterra review text found that specifically complains "follow-ups never sent". That claim rests on vendor statistics (Momencio). No Indian user reviews specific to Indic-card accuracy found.
