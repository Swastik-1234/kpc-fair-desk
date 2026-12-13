# Business-card digitisation products: end-to-end teardown (Sansan/Eight, CamCard Business, Zoho Card Scanner, HubSpot, Salesforce add-ons, ABBYY BCR)

Research date: 2026-12-13. Scope limits: about 18 tool calls. Several primary help sites (jp-help.sansan.com, support.abbyy.com) returned HTTP 403 to automated fetch, and jp.sansan.com feature pages are JS-rendered (no content fetched). The most detailed primary source found was the **Sansan Start Book (PDF, dated 2026/02)**, which was downloaded and text-extracted. Coverage of CamCard Business and Salesforce is the weakest.

## Q1. What exactly does Sansan do between "photo taken" and "contact available", and what accuracy and turnaround does it promise?

### Takeaway
Sansan uses a hybrid pipeline: image capture (office scanner or phone app), then AI recognition of card sections, then human operators enter the data, then a human final check. It claims "99.9%" accuracy (newer English pages say "almost 100%"). Turnaround is next business day for up to 20 cards per user ID per weekday. Bulk mail-in scanning can take 2–3 weeks. The exchange date the user enters at capture drives the person timeline and job-change news.

### Cited Findings
**Capture flow (Sansan)**
- There are two capture modes. "まとめてスキャン" (batch) uses a dedicated office scanner. "その場でスキャン" (on the spot) uses the smartphone app when away from the office. The guide tells users to pick by location and card volume. — [Sansan Start Book PDF, 2026/02](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- Scanner flow on the paired tablet/PC: (1) select department, (2) select or search the user's name (the card owner), (3) select the card exchange date ("名刺交換日は不明", meaning "exchange date unknown", if not known), (4) start scan. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- App flow: open the camera, choose [名刺撮影] (photograph card) for paper cards or [QR読み取り] (read QR) for a digital business card QR. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- The exchange date is load-bearing. It is used to build the person's career history correctly and to share personnel-change news with colleagues. The guide warns that scanning a 3-year-old card with today's date makes an outdated title look like the latest, so a 部長 (department head) appears "demoted" to 課長 (section manager). — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- The scanner processes 100 cards in "as fast as 5 minutes" and can read handwritten exchange dates. Scanner and mobile capture are claimed to give the same accuracy. — [Sansan Features (EN)](https://www.sansan.com/en/features/)
- A mail-in bulk import service (名刺取込サービス) exists for large backlogs. Sansan-side scanning can take 2–3 weeks. — [Sansan best practice: meishi import service](https://sin.sansan.com/best_practice/meishi-import-service/) (via search snippet; not fetched)
- Digital business cards: users register their own card, issue a URL (with an expiry and a max-receive count, within admin limits), and send it by QR, email or chat. Recipients need not be Sansan users. The guide notes "digitising the photographed card may take time" and that a notification arrives when registration completes. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)

**Extraction method and accuracy**
- IR deck: "Digitizes business card data with 99.9% accuracy". Process stages are "AI: Data entry → Human: Manual entry → Human: Final check". — [Sansan IR presentation, Oct 2020 (older)](https://ir.corp-sansan.com/en/ir/library/presentation/main/02/teaserItems2/03/linkList/00/link/sansan_presentation_en_final.pdf); [FY2020 Q2 deck, Jan 2021](https://ir.corp-sansan.com/en/ir/news/news391044820607604029/main/0/link/Presentation%20Material%20for%20FY2020%20Q2_en.pdf)
- The current EN features page says AI recognises card details and sections, "followed by human data entry, to ensure almost 100% accuracy". The FAQ there cites "99.9% accuracy". Stated rationale: cards have no fixed format and contain items the system cannot recognise. — [Sansan Features (EN)](https://www.sansan.com/en/features/)
- Sansan reporting frames reducing the share of manual entry as a cost and competitiveness goal. — summarised in search results from [Sansan IR / logmi finance coverage](https://finance.logmi.jp/en/articles/382552) (not independently fetched; treat as secondary)
- I found no independent audit of the 99.9% figure.

**Turnaround**
- "平日1日20枚/IDまであれば翌営業日中にデータ化" means up to 20 cards per user ID per weekday are digitised within the next business day. Cards over 20 complete later. — Sansan official site, via search snippet ([jp.sansan.com/function/meishi](https://jp.sansan.com/function/meishi/); page JS-rendered, not directly fetched; also cited by [Admina/Money Forward](https://admina.moneyforward.com/jp/blog/sansan))
- G2 reviewers: "Sometimes it takes time to digitalize the data you scanned." — [G2 Sansan reviews](https://www.g2.com/products/sansan/reviews)

**Eight (consumer app, same company)**
- Eight users photograph a card. The image goes to a server and operators input it, so users wait. Reviewers say it is "somewhat slow but accurate". — [Applivi review](https://app-liv.jp/221067/); [docomo app review](https://apprev.smt.docomo.ne.jp/article/00cd519/); [@DIME](https://dime.jp/genre/2026867/)
- Basic features are free. Full-field, double-sided digitisation is part of paid Eight Premium. — [Eight App Store listing (JP)](https://apps.apple.com/JP/app/id444423637)
- I found no official Eight turnaround time.

### Inferences
- Sansan's "contact available" event happens after a human pass, not at capture. Between those points a card sits in a "being digitised" state, though I could not confirm the exact status label from the sources. The 20 cards/ID/day cap shows that human labour is the throughput constraint.
- Requiring the exchange date at capture is a key design choice. It turns a stack of cards into a time-ordered relationship history, and it is the basis for detecting job changes.

### Gaps
- Exact intermediate UI states (e.g. "データ化中", meaning "being digitised") and how low-confidence fields are flagged. Sansan's model is that humans resolve ambiguity, and there was no public detail on per-field confidence UI.
- Whether front/back is captured as standard in Sansan (Eight restricts double-sided to Premium). No primary statement found.
- Offline capture behaviour in the Sansan app was not documented in the sources fetched.

## Q2. How do Sansan, CamCard and Zoho detect and merge duplicates, and what do users complain about?

### Takeaway
Sansan merges ("名寄せ", consolidating records into one) at the **person** level. Auto-merge runs some time after digitisation when the name plus another attribute (company, address, email) match. Users merge manually otherwise. The newest-dated card becomes the person's current info, and all cards stay as a timeline. Zoho's Card Scanner dedupes only on **email** for Leads/Contacts and prompts a merge on save, but it creates **duplicate Accounts** when company names differ trivially. CamCard duplicate handling is poorly documented, and complaints come mainly from competitor-written pages.

### Cited Findings
**Sansan**
- Auto-merge happens when the name plus address, company name or email match. It runs some time after digitisation. If it does not happen, users must merge manually. After merging, the most recently exchanged card becomes the latest info. — [ASCII.jp walkthrough (older, ~2018)](https://ascii.jp/elem/000/001/632/1632658/); Sansan best-practice page [名寄せ](https://jp.sansan.com/best-practice/data-check-of-namecard-2/) (title only fetched)
- Sansan help article "About Combining Duplicates" describes flagging cards that share a name or email address. Other matching patterns include name+address and name+company+URL. — [jp-help.sansan.com/hc/articles/206508507](https://jp-help.sansan.com/hc/articles/206508507) (403 on fetch; content from search snippet)
- Person page: shows the card with the **newest exchange date in the company**. Colleagues' info is shown per person, not per card. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- "Name card history" timeline: cards for the same person are listed chronologically so you can see department and title changes, including the person's department and title at the time each colleague met them. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)

**Zoho CRM Card Scanner**
- Flow: tap Scan Business Card, review the extracted details, save, then choose Lead or Contact. Email is the default unique field. If a lead or contact exists, the app prompts to merge on save. For existing duplicates, use "find and merge" per record or the Deduplication tool across unique fields. — [Zoho FAQ on Card Scanner App](https://help.zoho.com/portal/en/kb/crm/faqs/card-scanner-app/articles/faqs-on-card-scanner-app)
- Complaint (community thread "Card Scanner app creating duplicate Accounts", which runs to 30+ pages): "ABC (US) CO., LTD" scanned as "ABC(US) CO., LTD" created a new Account. The user asked to pick an existing CRM Account during scanning. Deleting by creation date fails because new Contacts are already linked. No Zoho fix was visible in the fetched content. — [Zoho Community thread](https://help.zoho.com/portal/en/community/topic/card-scanner-app-creating-duplicate-accounts)

**CamCard (INTSIG)**
- Competitor (Mobilo) claims CamCard reviews often cite scan accuracy, duplicate contacts, limited team features and clumsy cloud sync. — [Mobilo: Honest CamCard Reviews](https://www.mobilocard.com/post/camcard-reviews) (competitor-authored, so treat as biased)
- CamCard for Salesforce: a scanned card matching an existing Salesforce lead produced an error and blocked attaching the card. Sync was delayed ("force close and reopen"). — [JustUseApp CamCard for Salesforce reviews (≈2019, old)](https://justuseapp.com/en/app/1094124803/camcard-for-salesforce/reviews)
- Note: one search summary wrongly called Sansan "the company behind CamCard". CamCard is INTSIG's product. Disregard that claim.

### Inferences
- Design spectrum: Sansan keeps all cards as a person entity with a history, and merges are server-side and delayed. CRM-native scanners (Zoho, HubSpot) create a CRM record immediately and rely on the CRM's own unique-field rules (email). That works for people but fails for company entities, where normalising names (spacing, punctuation, "Co., Ltd") is the hard part.

### Gaps
- Sansan unmerge (split) behaviour and company-level (法人) dedupe keys (e.g. 法人番号, the Japanese corporate number). Not found in fetched sources.
- CamCard Business official dedupe documentation was not found (camcard.com/business returned 404).

## Q3. What notifications and alerts exist?

### Takeaway
Sansan has a News feed with three streams: personnel changes for people you have contact with, company news, and internal news ("a colleague exchanged cards with X"). Personnel changes are detected from newly scanned cards (via merge) plus public org-change data, and pushed to everyone holding that person's card. Users can "follow" a company to get its news without holding a card. Eight notifies you when a connection updates their card (promotion or job change).

### Cited Findings
- News feed with three types: 人事異動 (e.g. "X was appointed Sales Director"), company news ("X Co. announces a new service"), and internal news ("a colleague exchanged cards with X"). Available on mobile. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- When auto-merge detects a title or department change, all employees holding that card are notified. Personnel-change info is also delivered from published org-restructuring data. Personnel news arrives morning and evening. — [Sansan official site via search snippet](https://jp.sansan.com/function/meishi/); [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- Company follow: receive a company's news even if you hold no card from it. — [Sansan Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- Eight: you are notified when a connection changes their card, and the update is reflected in your data. — [Eight App Store](https://apps.apple.com/JP/app/id444423637); [Eight blog, 2019 (older)](https://blog.8card.net/2019/07/09/welcometips-vol19/); [ITreview Eight reviews](https://www.itreview.jp/products/eight/reviews)
- Zoho and HubSpot scanner docs describe no relationship or job-change alerts. — [Zoho FAQ](https://help.zoho.com/portal/en/kb/crm/faqs/card-scanner-app/articles/faqs-on-card-scanner-app); [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app)

### Inferences
- "Colleague met the same person" is delivered as internal news in Sansan. A "new card from a known company" alert was not explicitly documented, though the company page aggregates contacts.

### Gaps
- Notification configuration (per-user opt-outs, email vs push frequency) was not found.

## Q4. Relationship maps, company DB, sharing, tags, owners, CRM sync, admin, and main screens

### Takeaway
Sansan's main screens are Card search, Person detail, Company detail, Org Tree, Contact Map, News and Sansan Labs/AI Search. Visibility can be company-wide, "My data" or specific departments/users. Admin controls cover SSO, IP and device restrictions, and logs. CRM sync is via Salesforce integration and API. HubSpot and Zoho are thin "scan, review, save into CRM" flows.

### Cited Findings
**Sansan screens**
- **Card tab / search:** search by company or name. Search scope can be All (company-wide network), My data, or a specific department/user. — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- **Person detail:** latest card, memos, colleagues' accumulated contact info, and a chronological card history. — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- **Company detail:** basic company info, accumulated internal info, and communication volume (card exchanges, emails, meetings). Displayed items depend on settings and contract. — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- **Org Tree (組織ツリー):** shows who at the client has contact with whom in your company, and when. **Uncontacted** people are shown from executive/manager data and public profile information (i.e. Sansan's company DB). — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf); EN: "find out who knows who" — [Sansan Features](https://www.sansan.com/en/features/)
- **Contact Map (接点マップ):** spread of contacts by department and title, used to find untouched departments. — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- **Sansan Labs (experimental):** AI industry summaries ("5-minute industry trends"), visit-route maker, meeting minutes maker. **AI Search** summarises Sansan data plus web info in chat, from person or company pages. — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)
- Other EN features: tagging, lists, memos, multilingual support, Contact Inbox (extracts contacts from email signatures, Japan only), compiled activity (emails, calls, meetings), targeted emails to lists with open/click analytics, Salesforce integration, API integration. Admin: 2FA, SAML, IP restrictions, device restrictions, usage log download. — [Sansan Features (EN)](https://www.sansan.com/en/features/)
- Digital card URL settings are bounded by admin configuration. — [Start Book](https://jp.sansan.com/contents-uploads/2026/02/sansan-start-book.pdf)

**HubSpot (native mobile scanner)**
- Steps: create icon, "Scan card or QR code", photograph (with guidance on lighting and glare), drag 4 corner points to outline the card, map and edit properties, Save, land on the contact record ("Contact saved"), then "Scan another card". Requires Android or iOS 16+. Not on iPad. — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app)
- Fields: email, first name, last name, job title, phone, website, street address, postal code. Source is tagged as Original Traffic Source drill-down MOBILE_IOS/MOBILE_ANDROID plus "business-card-scanner". Free. — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app); [HubSpot product page](https://www.hubspot.com/products/business-card-scanner-app)
- The KB does not describe dedupe, company association or offline behaviour. (HubSpot generally dedupes contacts by email; not verified for the scanner path.) — [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app)

**Zoho**
- Fields: first/last name, company, title, multiple emails, phone numbers, website, address, X/Twitter ID. OCR-based, with no accuracy figure. Unlimited cards. All editions. Scanned text is stored in a local DB structured to match CRM for syncing. — [Zoho FAQ](https://help.zoho.com/portal/en/kb/crm/faqs/card-scanner-app/articles/faqs-on-card-scanner-app)

**Salesforce / third party**
- Salesforce has no first-party scanner in the sources checked. Third-party apps fill the gap: CamCard for Salesforce (INTSIG) — [AppGrooves listing](https://appgrooves.com/app/camcard-for-salesforce-scan-bizcard-to-salesforce-by-intsig-information-co-ltd). Snap2CRM for HubSpot submits scans through a HubSpot form and needs its own subscription. — [HubSpot Marketplace: Snap2CRM](https://ecosystem.hubspot.com/marketplace/listing/snap2crm)

**CamCard**
- Vendor claims 99.99% accuracy (marketing). A 2026 roundup credits strong CJK OCR across 16+ languages. — [cardmunch roundup 2026](https://cardmunch.com/apps/best-business-card-scanner-apps/) (third-party, unverified)

### Inferences
- The "who knows this person" pattern needs three things: (a) person-level merge across all employees' cards, (b) per-card owner and exchange date, and (c) an external company/officer DB to show the people nobody has met yet.

### Gaps
- Sansan to Salesforce field mapping, sync direction and conflict handling: no primary doc fetched.
- Sansan owner-assignment and share-permission granularity beyond search scope were not found.
- CamCard Business admin, sharing and CRM-mapping docs were not retrieved (site 404).

## Q5. ABBYY Business Card Reader: what was discontinued, when, and why?

### Takeaway
ABBYY ended BCR for **Android** (and ABBYY Account sync / the BCR Web platform for iOS) on **September 18, 2023**. The iOS app was stated to remain available, but without cloud sync. No official reason was found.

### Cited Findings
- ABBYY "Mobile Apps EOL Announcement": official end of life is September 18, 2023, and ABBYY no longer supports the listed products. FineReader PDF Mobile for iOS and BCR for iOS "are still shipping, supported and available". — [ABBYY support EOL notice](https://support.abbyy.com/hc/en-us/articles/19657953214867-Mobile-Apps-EOL-Announcement) (403 on fetch; content from search snippet)
- From September 18, 2023 the iOS BCR no longer syncs with ABBYY Account or BCR Web. — [ABBYY: Termination of synchronization in BCR for iOS](https://support.abbyy.com/hc/en-us/articles/20012109811731-Termination-of-synchronization-with-ABBYY-Account-in-BCR-for-iOS)
- Covve (a competitor) gives August 17 as the Google Play removal date and September 18 as EOL, gives no ABBYY reason, and only speculates (costs, competition). — [Covve: What happened to ABBYY](https://covve.com/opinion/what-happened-to-abbyy)

### Inferences
- The timing fits ABBYY's strategic shift to enterprise IDP (Vantage) away from consumer mobile apps. This is an inference, not an ABBYY statement.

### Gaps
- No official stated reason. Current (Dec 2026) iOS App Store status was not verified directly.

## Q6. What do review sites say are the biggest weaknesses?

### Takeaway
Sansan: slow digitisation (human step), occasional inaccuracies needing manual correction, camera auto-detect failing on complex cards, and thin SFA/MA functions. The sample sizes are small (G2 has 17 reviews, 4.5/5). Zoho: duplicate Accounts. CamCard: OCR inconsistency, weak team edition versus personal, and Salesforce sync glitches (older reviews).

### Cited Findings
- Sansan G2: 4.5/5 from 17 reviews. Cons: "Sometimes it takes time to digitalize the data", camera auto-detection struggles on complicated cards, "not enough SFA and MA function". — [G2 Sansan reviews](https://www.g2.com/products/sansan/reviews)
- Sansan Capterra UK: the scan is sometimes not entirely accurate and needs manual correction. Only 2 reviews. — [Capterra UK Sansan](https://www.capterra.co.uk/software/135331/sansan)
- Eight: operator entry is accurate but slow. — [Applivi](https://app-liv.jp/221067/); 501 reviews aggregated at [ITreview Eight](https://www.itreview.jp/products/eight/reviews)
- CamCard Business: about 3.1/5 on ~60 reviews. The team version is weaker than personal (Outlook sync "a headache"), with customer-service issues after merging cards. — [spark.mwm.ai CamCard Business](https://spark.mwm.ai/us/apps/camcard-business/914507252) (aggregator)
- CamCard for Salesforce: delayed sync and errors on existing leads (≈2019). — [JustUseApp](https://justuseapp.com/en/app/1094124803/camcard-for-salesforce/reviews)
- Zoho: duplicate Accounts from company-name variants. — [Zoho Community](https://help.zoho.com/portal/en/community/topic/card-scanner-app-creating-duplicate-accounts)
- HubSpot community: people increasingly share LinkedIn QR codes instead of cards. HubSpot now offers QR scanning in the same flow. — [HubSpot Community](https://community.hubspot.com/t/hubspot-mobile-app-linkedin-qr-code-scanner/81677.md); [HubSpot KB](https://knowledge.hubspot.com/import-and-export/import-contacts-on-the-hubspot-mobile-app)

### Inferences
- There is a recurring tradeoff. Human-verified pipelines (Sansan, Eight) win on accuracy but lose on latency. Instant OCR pipelines (Zoho, HubSpot, CamCard) win on speed but push correction and dedupe work onto the user, and company-entity dedupe is the most common failure.

### Gaps
- No direct App Store review text for Sansan was retrieved. G2/Capterra samples are too small to show patterns.
