# Compliance rules, channel API limits and failure modes for following up trade-fair contacts (Indian manufacturer, as of Dec 2026)

Not legal advice. Researched 10 Dec 2026. Many sources are secondary (law-firm blogs, vendor docs); primary texts are flagged where they were checked. Items marked "[unsourced]" in Inferences come from background knowledge and were not verified in this session.

## 1. India DPDP Act 2023 + DPDP Rules 2025: does a business card count as consent? What applies as of Dec 2026?

### Takeaway
As of Dec 2026 the substantive DPDP obligations (notice, consent, Section 7 legitimate uses, rights, breach rules) are **not yet in force**. They start **13 May 2027** (18 months after the Rules were notified on 14 Nov 2025). Build for them now anyway. Under the Act, a card handed over at a fair most plausibly falls under **Section 7(a) "voluntarily provided" legitimate use**. That covers follow-up for the purpose the card was given, until the person objects. It is not blanket marketing consent. B2B contact data is **not exempt**.

### Cited Findings
- MeitY notified the DPDP Rules, 2025 on **14 Nov 2025**. Rules 1, 2 and 17–21 (definitions, Data Protection Board set-up) took effect on publication. Rule 4 (consent managers) takes effect on a date still to be notified; the SCC article gives none, though other outlets mention ~12 months. Rules 3, 5–16, 22 and 23 take effect **18 months after publication**. — [SCC Online, 26 Dec 2025](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/); [YourStory](https://yourstory.com/2025/11/digital-personal-data-protection-dpdp-rules-2025-rollout-over-18-months). Outlets disagree on the phase length ("12–18 months" vs "18 months"): [Deccan Herald](https://www.deccanherald.com/amp/story/india%2Fcentre-notifies-dpdp-rules-implementation-planned-in-phases-spread-over-12-18-months-3798465)
- Section 7 legitimate uses (and ss. 7–10, Rule 5) apply from **13 May 2027**. — [Taxmann](https://www.taxmann.com/post/blog/legitimate-uses-section-7-dpdp-act); [Taxguru](https://taxguru.in/?p=1006520)
- **Section 7(a)**: processing is allowed "for the specified purpose for which the Data Principal voluntarily provided" the data, "where she has not indicated that she does not consent". Taxmann calls this deemed consent. It is limited to that purpose and ends when the person says so. Taxmann's pharmacy example: a phone number given for a receipt does **not** permit advertising. Its broker example: the broker must stop once the person says she no longer needs help. — [Taxmann](https://www.taxmann.com/post/blog/legitimate-uses-section-7-dpdp-act)
- Section 7 is a closed list, unlike GDPR's legitimate interests. — [Taxguru](https://taxguru.in/?p=1006520); ELP warns that legitimate use "is not a backdoor": [ELP Law, Dec 2025](https://elplaw.in/leadership/legitimate-use-and-its-probable-boundaries/)
- The Act can apply to B2B processing of professional contact info (names, work emails, phone numbers); B2B use is not exempt. Buying a B2B list does not give marketing permission. — [easyinsights.ai](https://easyinsights.ai/blog/?p=11980) (vendor blog); see also [Linklaters](https://www.linklaters.com/Insights/Data-Protected/Data-Protected---India)
- Consent, where used, must be "free, specific, informed, unconditional and unambiguous", given through clear affirmative action. — [Linklaters](https://www.linklaters.com/Insights/Data-Protected/Data-Protected---India)
- **Rule 3 notice** must: be clear and separate from other information, in plain language; describe the personal data and the purpose; give the fiduciary's contact details; and give the means to withdraw consent, seek redress and exercise rights. — [SCC Online](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/). Under Section 5, notice is tied to a consent request, so Section 7 processing carries no statutory notice duty. — [Taxmann](https://www.taxmann.com/post/blog/legitimate-uses-section-7-dpdp-act)
- **Rule 8 retention**: delete once the purpose is served unless a law requires retention; give at least **48 hours' notice** before erasure; keep processing logs at least **1 year**. — [SCC Online](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/)
- **Rule 7 breach**: notify the Board and affected principals "without delay", with details of nature, time, impact and mitigation. SCC does not give a 72-hour figure. — [SCC Online](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/)
- **Penalties (Schedule)**: up to ₹250 crore for failing to keep reasonable security safeguards; up to ₹200 crore for failing to notify a breach; up to ₹50 crore for any other breach of the Act or Rules. The Data Protection Board imposes them after a hearing. — [DPDPA Schedule](https://dpdpa.com/theschedule.html); [Bar & Bench](https://www.barandbench.com/law-firms/view-point/companies-can-save-up-to-250-crore-navigating-the-dpdp-act-2023); [Act text, India Code](https://www.indiacode.nic.in/bitstream/123456789/22037/2/a2023-22.pdf)

### Inferences
- Guardrail: record in each contact's record the **purpose context**: "met at [fair], [date], asked about X / requested quote / requested sample". Limit 7(a)-based messages to that purpose (quote, sample, the specific product discussed). Ongoing newsletters or unrelated promotions need consent.
- Guardrail: every message carries a simple "reply STOP / tell us not to contact you" path. Treat any objection as an immediate, permanent suppression across all channels and all reps (7(a) ends on objection).
- Guardrail: retention timer. If a contact never replies or engages, the purpose lapses; schedule erasure (with ≥48 h notice from May 2027) and keep a 1-year processing log in Sheets.
- Rights such as access, correction and erasure under ss. 11–14 also apply from May 2027. **[unsourced]** Rules reportedly require a response within 90 days; this was not confirmed in this session.
- Penalties are per-breach maximums, and enforcement can't start before May 2027, so near-term legal risk in Dec 2026 is low. Building to the standard now avoids rework.

### Gaps
- Exact Rule 4 (consent manager) commencement date; the 90-day rights-response timeline; whether the Section 3 "publicly available data" exclusion could cover card data (likely not, but unverified).
- No Indian authority or case was found specifically on business/visiting cards.

## 2. TRAI TCCCPR 2018 and amendments: does it apply to WhatsApp or to calls from salespeople's personal phones?

### Takeaway
TCCCPR governs commercial calls and SMS on **telecom networks** (mobile numbers). The **Feb 2025** Second Amendment requires **140-series** numbers for promotional calls and the **1600-series** for transactional and service calls. It sets tougher penalties, including disconnecting senders who use 10-digit numbers for telemarketing. It does **not** cover OTT apps like WhatsApp. Calls from reps' personal 10-digit phones to buyers are the grey zone: one-to-one relationship calls are normal, but scripted, mass promotional calling from personal SIMs is the exact pattern TRAI targets.

### Cited Findings
- The Feb 2025 amendment keeps the 140 series for promotional calls and assigns the new 1600 series to transactional and service calls. — [JSA Law, Feb 2025](https://www.jsalaw.com/wp-content/uploads/2025/02/JSA-Prism-Telecommunications_February-2025_TCCCPR-amendments.Final_.pdf); [TRAI PR 11/2025](https://cms.trai.gov.in/sites/default/files/2025-02/PR_No.11of2025.pdf); [Fonearena](https://www.fonearena.com/blog/446114/trai-tcccpr-2025-tougher-rules-spam-calls-sms.html). India TV wrongly reports 1600 as replacing 140 for promotional calls: [India TV](https://www.indiatvnews.com/technology/news/trai-new-rules-promotional-calls-sms-to-have-standardised-identifiers-fines-increased-for-violations-2025-02-17-976560)
- TRAI clarification (July 2026): entities in every sector must use 140xx numbers for promotional calls; calls from the 140 series may not be tagged or filtered other than by DND blocking. — [TRAI PR 91/2026](https://trai.gov.in/sites/default/files/2026-07/PR_No91of2026.pdf)
- Telemarketing from 10-digit numbers is banned and violators face disconnection. — [Kashmir Monitor](https://www.thekashmirmonitor.net/major-relief-from-spam-calls-trai-bans-10-digit-numbers-for-telemarketing)
- A draft **Third Amendment 2026** was under consultation (an operator response is on file), and in Sep 2026 TRAI reportedly tightened the rules further, bringing AI-based spam detection and robocalls into the framework. — [TRAI file](https://www.trai.gov.in/sites/default/files/2026-04/TTL%20Response%20on%20Draft%20TCCCPR%20%28Third%20Amendment%29%20Regulations%202026%20dated%2019.04.2025.pdf); [Telangana Today, Sep 2026](https://telanganatoday.com/trai-tightens-anti-spam-rules-brings-ai-detection-and-robocalls-under-framework); [Bar & Bench, on AI telemarketing](https://www.barandbench.com/law-firms/view-point/trais-crackdown-on-spam-calls-and-ai-driven-telemarketing). TRAI PR 119/2026 (18 Sep 2026) is a scanned PDF that could not be read: [TRAI PR 119/2026](https://www.trai.gov.in/sites/default/files/2026-09/PR_No119of2026.pdf)
- The 2025 rules apply only to calls and messages sent to mobile numbers, not OTT apps such as WhatsApp; a telecom industry body said they don't address WhatsApp spam. — [Outlook Business](https://www.outlookbusiness.com/corporate/telcos-disappointed-with-new-trai-rules-to-curb-spam-calls-heres-why)

### Inferences
- Guardrail: the agent must **never auto-dial or robocall**, and must never generate scripted bulk-call lists for reps' personal SIMs. Phone follow-ups stay one-to-one, human-initiated and tied to an existing fair conversation. If the company ever runs promotional SMS or calls, it needs DLT registration and 140-series numbers; that is out of scope for a 300-card follow-up.
- Guardrail: honour DND/NCPR status before any phone call. **[unsourced]** The 2018 rules provide the NCPR/DND registry; checking it needs a telco/DLT integration, so the agent can at most flag the issue.
- WhatsApp outreach is governed by Meta policy (section 4) plus DPDP, not by TRAI.

### Gaps
- Final text and commencement date of any 2026 Third Amendment; whether TRAI treats a business's routine B2B calls from employees' personal numbers as "unregistered telemarketing" (no authoritative guidance found).

## 3. GDPR + ePrivacy for cold B2B email to an EU importer met at a fair

### Takeaway
Two layers apply. GDPR (a lawful basis for processing; Art. 6(1)(f) legitimate interest is usually viable, with a documented balancing test) **plus** national ePrivacy/unfair-competition rules for the email itself. **Germany's UWG §7 is strict**: prior express consent is needed even B2B, and the only fallback is the narrow existing-customer exemption. German regulators (DSK) say a card handed over *expressly so the company can send information or follow up* can be valid consent. Practical rule: send a personal, one-to-one email about what was actually discussed, never a newsletter blast, with an opt-out and privacy link.

### Cited Findings
- German DSK guidance: business cards left at trade fairs "expressly for the purpose of sending information or making further business contact" may in principle be valid consent. Direct marketing can rest on Art. 6(1)(f) but the balancing must be documented and must not breach UWG §7. — [Morgan Lewis, Mar 2022](https://www.morganlewis.com/blogs/sourcingatmorganlewis/2022/03/germany-updates-privacy-guidance-through-unfair-competition-act)
- UWG §7(2) No. 2 requires prior express consent for advertising email with no general B2B exemption; the existing-customer exception is in §7(3). A GDPR basis alone does not authorise the email under UWG. — [Overloop](https://overloop.com/blog/b2b-cold-email-germany-gdpr-compliance); [WBS Legal (DE)](https://www.wbs.legal/it-und-internet-recht/datenschutzrecht/achtung-beim-direktmarketing-das-muessen-sie-bei-kaltakquise-beachten-78731/); [Marini Systems, B2B outreach in mechanical engineering](https://marini.systems/en/blog/gdpr-b2b-outreach-mechanical-engineering/)
- Under UWG §7, competitors and trade associations can send cease-and-desist letters (Abmahnung) and seek injunctions. — [LeadGenius](https://www.leadgenius.com/resources/best-b2b-data-provider-for-germany-gdpr-uwg-and-how-to-stay-out-of-court)
- Country differences (overview): [certified-senders.org](https://certified-senders.org/?p=7891)
- For WhatsApp to EU contacts, a generic opt-in may not meet GDPR transparency; the privacy notice should name WhatsApp as a channel. — [CM.com](https://www.cm.com/blog/whatsapp-opt-in/)

### Inferences
- Guardrails for the EU contact:
  - Email only.
  - The first message references the specific booth conversation and the request ("as discussed at [fair] on [date], you asked for drawings/quote for X"). This keeps it inside the DSK "expressly for further business contact" reading.
  - No newsletter enrolment without double opt-in.
  - Every email includes sender identity (legal entity, address), how the address was obtained, a link to a privacy notice, and a one-line opt-out honoured within 48 h.
  - Log the source and consent evidence (photo of the card plus a rep note saying "asked us to follow up").
- **[unsourced]** GDPR Art. 14 (data not obtained from the subject) is arguably not triggered because the card came directly from the person, so Art. 13 applies instead. The privacy notice should cover controller identity, purposes, legal basis (6(1)(f) and the interest relied on), recipients (Google/Meta as processors), international transfer (the data is held by an Indian company, with no EU adequacy decision for India), retention, rights, and the right to object to direct marketing (Art. 21(2)–(3), absolute). An Indian company targeting EU contacts may fall under Art. 3(2), with an Art. 27 EU-representative question; low-volume follow-up could argue the "occasional" exemption.
- **[unsourced]** France (CNIL) allows B2B email without consent if the message relates to the recipient's profession and includes an opt-out. The Netherlands is commonly described as more permissive for B2B to corporate addresses. Neither was verified this session.

### Gaps
- No German court ruling found confirming that a fair business card satisfies UWG "express consent"; the EDPB has no B2B-specific fair guidance in hand. The country of the EU importer is unknown; rules differ.

## 4. WhatsApp Business Platform (Cloud API) rules as of Dec 2026

### Takeaway
Key 2025–2026 changes:
- **Per-message pricing** since **1 Jul 2025**.
- Utility templates inside the 24-hour window were free until **30 Sep 2026** and are **charged from 1 Oct 2026**.
- Service messages: **1,000 free per number per month from 1 Oct 2026**.
- India marketing rates rose **1 Jan 2026**.
- Messaging limits are set **per business portfolio** since **7 Oct 2025**.
- Adaptive **per-user marketing caps** exist.
- **General-purpose AI chatbots** have been banned from the Business API since **15 Jan 2026**. Business-purpose agents (sales, support, notifications) remain allowed.

Business-initiated messages to fair contacts need **opt-in** and an **approved template**. Free-form text is only allowed inside the 24-hour window after the buyer messages.

### Cited Findings
- **Pricing model**: per delivered message, by category (marketing, utility, authentication templates; service and "Meta Business Agent" non-template messages, the latter added 1 Jul 2026) and by recipient country code. — [Meta pricing docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- **24-hour customer service window**: opens or resets with each user message or call. Non-template messages are allowed only while the window is open; outside it, only templates. — [Meta pricing docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- **2026 pricing changes**:
  - Utility in an open window: free 1 Jul 2025 – 30 Sep 2026, charged from 1 Oct 2026.
  - Service messages: 1,000 free per number per month from 1 Oct 2026, with no rollover. Without a payment method, service messages stop delivering after the free tier.
  - India marketing rate up 1 Jan 2026; India authentication-international up 1 Apr 2026.
  - INR billing migration due by 31 Dec 2026.
  - Rates change only on 1 Jan, 1 Apr, 1 Jul or 1 Oct.
  - Volume tiers apply only to utility and authentication.

  — [Meta pricing docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing)
- India rates as of Jul 2025 (secondary; sources disagree, possibly pre-tax vs tax-inclusive): marketing ≈₹0.78–0.86, utility and authentication ≈₹0.11–0.13 per message, service free. — [MyOperator](https://support.myoperator.com/portal/en/kb/articles/whatsapp-has-shifted-to-per-message-pricing-effective-july-1-2025-based-on-message-categories-and-your-recipient-s-country-in-india-there-are-three-paid-categories); [exchange4media](https://www.exchange4media.com/marketing-news/whatsapp-introduces-permessage-billing-for-business-messaging-144935.html); [WATI](https://support.wati.io/en/articles/11561662-message-based-pricing-all-you-need-to-know)
- **Messaging limits**: since 7 Oct 2025 they are set per business portfolio (2,000 / 10,000 / 100,000 / unlimited unique users per 24 h), shared across numbers. — [Meta messaging limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits); [upcoming changes page](https://developers.facebook.com/documentation/business-messaging/whatsapp/upcoming-messaging-limits-changes/). A vendor says new unverified portfolios start at 250 per day (unconfirmed): [Chatarmin](https://chatarmin.com/en/blog/whats-app-messaging-limits)
- **Per-user marketing limits**: WhatsApp may cap how many marketing templates a user receives from *any* business in a period; the cap adapts to engagement. It is not active for business numbers in EEA/UK/JP/KR. Failed sends return an error and are not charged. — [Meta per-user limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/per-user-limits/). A vendor's "~2 per day" figure is unverified: [GoHighLevel help](https://gohighlevelassist.freshdesk.com/support/solutions/articles/155000004311-per-user-marketing-template-message-limits)
- **Opt-in**: required before business-initiated messages outside the 24-hour window. Since Nov 2024 it can be general (it need not name WhatsApp) as long as local law is met. It must clearly name the business. Accepted methods include website, SMS, IVR and in-thread. Meta recommends separate opt-in per category and may review opt-in flows and rate-limit low-quality senders. — [Meta: Get opt-in](https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in); [WhatsApp Business Policy](https://whatsappbusiness.com/policy/)
- **AI chatbot policy**: a new "AI providers" clause in the Business Solution terms bars general-purpose AI assistants or LLM chatbots as the primary function. It applies to new users from 15 Oct 2025 and to all users from **15 Jan 2026**. Bots for support, sales, notifications and the like remain allowed. ChatGPT and Perplexity left WhatsApp. — [TechCrunch, 18 Oct 2025](https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform/); [respond.io](https://respond.io/blog/whatsapp-general-purpose-chatbots-ban); [Business Standard](https://www.business-standard.com/technology/tech-news/meta-bans-ai-chatbots-from-whatsapp-business-api-chatgpt-to-shut-down-jan-2026-125102200335_1.html)
- Meta is also limiting broadcast messages on the consumer app and the Business app. — [TechCrunch, Mar 2025](https://techcrunch.com/2025/03/18/whatsapp-will-soon-limit-number-of-broadcast-messages-users-and-businesses-can-send)

### Inferences
- Guardrails:
  - **Templates**: the first contact after the fair should use an approved **marketing** template (a quote or sample offer counts as marketing; "utility" is only for transactions the user requested, e.g. confirming sample dispatch). Free-form AI drafts go only inside an open 24-hour window.
  - **Opt-in**: treat the rep's note "buyer asked us to WhatsApp" plus the number on the card as opt-in evidence. Without it, use email or phone.
  - **Throttle and suppress**: one marketing template per contact until a reply; stop on block or STOP.
  - **Errors**: handle per-user-limit errors (not charged) by falling back to email, not retrying.
- The agent is a human-approved sales-drafting tool, not an open-ended assistant, so it falls under allowed business use. Don't expose a general Q&A bot to buyers.
- **Business app vs API for 4 reps [unsourced]**: the free WhatsApp Business app has no API. Automation requires the Cloud API via Meta directly or a BSP. Meta's 2025 "coexistence" lets one number use both the app and the Cloud API. The app supports a limited number of linked devices. Unofficial automation of the app or personal WhatsApp (e.g. web-scraping libraries) risks bans.
- Cost for 300 contacts is trivial (≈300 × ~₹0.9–1.1 ≈ a few hundred ₹), so pricing is not the constraint; quality rating and opt-in are.

### Gaps
- Exact India INR rate card for Oct 2026 / Jan 2027 (in downloadable rate cards, not fetched); Meta's official coexistence and multi-device limits; quality-rating thresholds; the authoritative text of the AI-provider clause.

## 5. Gmail API, Google bulk-sender rules, OAuth scopes; Sheets and Calendar APIs

### Takeaway
At 300 emails the bulk-sender threshold (~5,000/day to personal Gmail) isn't reached, but SPF+DKIM+DMARC are required for all senders, and Google **ramped enforcement (temporary and permanent rejections) in Nov 2025**. Use **`gmail.send` (sensitive, not restricted)**, not `gmail.compose`/`modify`/`readonly` (restricted, needing a security assessment). Workspace caps a user at 2,000 sends/day and 500 recipients per API message. Sheets allows 60 reads and 60 writes per minute per user; batch writes.

### Cited Findings
- **Bulk sender**: close to 5,000+ messages in 24 h to personal Gmail accounts from the same primary domain. The status is permanent.
- **Timeline**: Feb 2024 start; 1 Jun 2024 deadline for one-click unsubscribe; Jun 2024 spam rate >0.3% loses mitigation; **Nov 2025: enforcement ramps up with temporary and permanent rejections of non-compliant traffic**.
- **All senders**: SPF or DKIM, valid forward and reverse DNS, TLS, RFC 5322, spam rate <0.3% (aim <0.1%).
- **Bulk senders additionally**: SPF and DKIM, DMARC at least p=none, From: aligned, one-click unsubscribe (RFC 8058) on marketing mail with requests honoured within 48 h. Transactional mail is exempt.
- **Scope**: the rules apply to mail sent to personal Gmail, not to Workspace recipients.

  — [Google Email sender guidelines FAQ](https://support.google.com/a/answer/14229414)
- Workspace sending limits: 2,000 per user per day (1,500 for mail merge, 500 on trial), rolling 24 h; 10,000 total recipients per day; 500 recipients per Gmail API message. — [Workspace sending limits](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace)
- Gmail API quota: 1,200,000 units per minute per project and 6,000 per minute per user; one page says charges beyond the free allowance start later in 2026 / 1 Apr 2027 (sources conflict). — [Gmail API quotas](https://developers.google.com/workspace/gmail/api/guides/quotas)
- **Scopes**:
  - `gmail.send` is **sensitive**.
  - `gmail.compose`, `gmail.modify`, `gmail.readonly`, `gmail.metadata` and `mail.google.com/` are **restricted**. Apps that store or transmit restricted-scope data must pass a security assessment.
  - Public apps need verification.

  — [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)
- **Sheets API**: 300 reads and 300 writes per minute per project; 60 reads and 60 writes per minute per user per project; each batchUpdate counts as one request; HTTP 429 when exceeded, so use exponential backoff. One localized page says over-quota charges are planned later in 2026 (conflicting). — [Sheets API limits](https://developers.google.com/sheets/api/limits)

### Inferences
- Guardrails:
  - **DNS**: verify SPF/DKIM/DMARC on the company domain before go-live. Many Indian SMEs send from gmail.com or poorly configured domains.
  - **Throttle**: stagger sends (e.g. ≤50/hour per rep).
  - **Unsubscribe**: add a List-Unsubscribe header anyway, since EU and DPDP opt-out apply regardless of volume.
  - **Spam rate**: watch it in Postmaster Tools.
  - **Sheets**: log via batched appends, one call per batch.
- **Drafts vs scopes**: if humans approve in Slack, the agent can hold drafts in its own store and call `messages.send` with `gmail.send`. Creating Gmail drafts needs `gmail.compose` (restricted).
- **Hackathon [unsourced]**: an "Internal" OAuth app inside the company's own Workspace org avoids verification. External apps in "Testing" mode are capped at 100 test users and refresh tokens expire after 7 days.
- **Calendar API [unsourced]**: create events with `start.dateTime` + `timeZone` (IANA, e.g. Asia/Kolkata), list attendees, and send invites with `sendUpdates=all`. Attendees see their local time. Show both times in the email body for the EU importer (CET/CEST vs IST, 3.5–4.5 h difference with DST). Sending invites to external attendees is "sending a message on the user's behalf", so require human approval.

### Gaps
- Official Calendar API timezone/attendee docs and OAuth testing-mode limits were not fetched this session; Gmail/Sheets billing start date conflicts.

## 6. Telegram Bot API (photos, voice notes) and Slack approvals

### Takeaway
Bots can **download files up to 20 MB** via getFile. Photos arrive as an array of PhotoSize variants (compressed); send them "as file" to get the original. Voice notes arrive as a `Voice` object (file_id, duration, mime_type). In groups, privacy mode stops bots seeing ordinary messages unless it is disabled. A self-hosted local Bot API server removes the download limit.

### Cited Findings
- `Message.photo` is an array of PhotoSize (file_id, width, height, optional file_size), one entry per size. `Voice` has file_id, file_unique_id, duration, optional mime_type and file_size. Document is a general file, distinct from photo and voice. The `can_read_all_group_messages` flag reflects whether privacy mode is disabled. A local Bot API server allows unlimited downloads and uploads up to 2,000 MB. — [Telegram Bot API](https://core.telegram.org/bots/api)
- 20 MB getFile download cap; the download link is valid for at least 1 hour; larger files fail with "file is too big". — [python-telegram-bot docs](https://docs.python-telegram-bot.org/en/v20.0a4/telegram.file.html); [Make community](https://community.make.com/t/telegram-download-file-size-limit-hit/83893); [aiogram discussion](https://github-redirect.dependabot.com/aiogram/aiogram/discussions/557)

### Inferences
- Guardrails:
  - **Photos**: pick the largest PhotoSize for business-card OCR, or tell reps to send cards "as file" for full resolution.
  - **Voice**: voice notes (OGG/Opus [unsourced]) are typically far under 20 MB.
  - **Access**: whitelist Telegram user IDs of the 4 reps, use 1:1 bot chats (avoiding the privacy-mode issue), and attribute each upload to its rep (needed for ownership/dedupe).
- **Slack [unsourced]**: use Block Kit buttons (Approve / Edit / Reject). Slack POSTs to your interactivity Request URL; verify the request signature and acknowledge within 3 s, doing the work asynchronously. Record approver ID and timestamp in Sheets as an audit trail.

### Gaps
- Slack interactivity docs and Telegram privacy-mode docs were not fetched (Bot API page too large; only first 100k chars read).

## 7. Real-world failure modes of post-fair follow-up

### Takeaway
The best-documented failure is simply **not following up**: industry-cited figures say ~80–87% of fair leads aren't effectively followed up, though the provenance is shaky. Other documented failures:
- duplicate and conflicting records with no single owner
- leads cooling while reps wait
- **fake "buyers" requesting quotes**, a known scam
- competitors scouting at the booth

I found no concrete sourced anecdote about forgotten samples or about two reps contacting the same buyer; treat those as plausible but undocumented here.

### Cited Findings
- "87% of leads captured at a tradeshow are never effectively followed up" (exhibition-industry research, cited in organiser guides). — [AGU exhibitor guide](https://www.agu.org/annual-meeting/-/media/CAADD158F9024EB38A01AC6FB7DD9DCA.ashx); [RSNA Closed-Loop Lead Management](https://rsna.org/uploadedFiles/RSNA/Content/Annual_Meeting/Technical_Exhibits/Already_an_Exhibitor/Closed-Loop%20Lead%20Management(1).pdf)
- CEIR: ">80%" not effectively followed up. — [EdWeek Market Brief](https://marketbrief.edweek.org/tag/sales/page/4/). Salesforce survey: 85%. — [Integrate](https://www.integrate.com/resources/blog/follow-trade-show-leads/)
- The 80% figure "wasn't backed up by hard facts"; Exhibitor magazine tested it in 2010; sales and marketing define "follow-up" differently. — [PFFC, 2013](https://pffc-online.com/blog/millman/11212-why-do-salespeople-only-follow-up-on-20-of-the-trade-show-leads)
- A fake-business-card experiment reports that 85% of exhibitors never followed up. — [ALN Data](https://alndata.com/is-your-company-wasting-trade-show-leads/)
- Duplicates across shows and CRM records; advice to dedupe before each show and **not** to auto-delete repeated entries for the same person. Name a single owner for the post-show list with a ~48 h deadline; give sales and marketing shared visibility of lead status to avoid double contact. — [Copper](https://www.copper.com/resources/trade-show-leads); [Exhibitor Online](https://www.exhibitoronline.com/topics/article.asp?ID=2289); [CompanionLink, Oct 2026 – bad contact data](https://www.companionlink.com/blog/2026/10/the-hidden-cost-of-bad-contact-data-on-the-trade-show-floor/); [Small Business Expo](https://www.thesmallbusinessexpo.com/blog/your-best-trade-show-leads-are-probably-going-cold/); [Momencio](https://momencio.com/the-trade-show-leads-aftermath)
- Fake buyers posing as real organisations request quotes for large quantities, then send fake orders or POs and ask for wire payment. Red flags: unusually large budget, unsolicited bulk quantity, "Dear Sir/Madam", wrong title. — [ASI Central, Apr 2024](https://members.asicentral.com/news/industry-news/april-2024/distributor-warns-of-scammer-posing-as-hvac-company-buyer/); [ASI, Oct 2023](https://members.asicentral.com/news/newsletters/promogram/october-2023/scammers-target-promo-firms-posing-as-buyers-from-clemson-cornell-ohio-university/); [GSA OIG fraud alert](https://www.gsaig.gov/news/fraud-alert-fake-government-requests-quotes); [NIST – scams and small manufacturers](https://nist.gov/document/scamsandsmallmanufacturerswebsitepdf)
- Exhibitors commonly view competitors' products, booths and materials at shows. — [Wisconsin DATCP](https://datcp.wi.gov/Pages/Publications/FairTradeShowExhibitors194.aspx). Assessing supplier legitimacy at fairs: [QualityInspection.org](https://qualityinspection.org/how-to-assess-suppliers-at-trade-shows-before-you-trust-them/)

### Inferences
Guardrails mapped to failure modes:
1. **No follow-up**: an SLA of first touch within 48 h, enforced by a queue in Sheets with Calendar reminders and escalation in Slack.
2. **Duplicate outreach**:
   - Resolve entities on normalised email domain + phone (E.164) + fuzzy name. Merge suggestions go to a human; never auto-delete or auto-merge.
   - Lock each contact to one owner rep; block sends to a contact or company already touched by another rep in the last N days.
3. **Wrong person/company merge**: never merge on company name alone (Rajkot and Delhi have many similarly named firms); require a matching domain or phone.
4. **Competitor or supplier contamination**:
   - Classify each card as buyer / supplier / competitor's distributor / service provider / unknown. Suppliers go to a separate procurement list, never a sales sequence.
   - **Price-gating**: no price list or quote in the first automated touch. Quotes require human approval plus a verified buyer signal (GSTIN or company domain check, a specific part drawing or RFQ). Flag competitor-adjacent contacts.
5. **Fake RFQ / payment scams**: flag huge unsolicited quantities, free-mail domains claiming to be large companies, and requests for wire or advance changes. Never change bank details by email.
6. **Generic mass emails**: each draft must cite at least one specific booth-conversation fact (from the rep's voice note or photo); block drafts that lack it.
7. **Promised samples forgotten**: extract commitments ("send sample of X by DATE", "send catalogue") from voice notes into a commitments table with a Calendar due date; close them only with dispatch evidence.

### Gaps
- No Reddit r/sales or r/manufacturing threads or Indian SME forum posts were retrieved (searches returned none), and there are no sourced anecdotes on forgotten samples or two-rep double outreach. The primary CEIR/Salesforce studies were not accessed.
