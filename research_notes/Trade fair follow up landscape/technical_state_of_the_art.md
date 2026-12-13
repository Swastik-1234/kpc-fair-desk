# Technical state of the art: extracting, validating, deduplicating and enriching trade-fair contacts (cards + Hinglish voice notes), India-specific — as of Dec 2026

Scope note: research budget was ~17 tool calls. Items marked "(not verified this session)" are from background knowledge and should be checked before being quoted as fact. Vendor numbers are flagged as vendor-reported.

## 1. Business-card extraction: VLMs vs classic OCR, failure modes, hallucination suppression

### Takeaway
No public benchmark measures business cards specifically, but the closest evidence says strong multimodal LLMs reading the image directly match or beat OCR-then-LLM pipelines on business-document key-value extraction. The main risk is confident hallucination on degraded input, and research shows models can be trained or prompted to abstain. Azure's dedicated business-card model is deprecated from v4.0 onward, so the classic "prebuilt card API" route is a dead end.

### Cited Findings
- Azure Document Intelligence: "Starting with Document Intelligence v4.0, and going forward, the business card model (prebuilt-businessCard) is deprecated." It is still available only in v3.1:2023-07-31 (GA), v3.0:2022-08-31 (marked retiring) and v2.1 (retiring). Page updated 2026-10-19. — [Microsoft Learn: business card](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/business-card)
- Azure v2.1 card schema separated MobilePhones, Faxes, WorkPhones and OtherPhones, plus ContactNames, CompanyNames, Departments, JobTitles, Emails, Websites and Addresses. Locales were en-us/au/ca/gb/in only, so no Indic scripts. The minimum text height is 12 px on a 1024x768 image (about 8 pt at 150 dpi), and Microsoft advises "one clear photo… per document". — [Microsoft Learn: business card](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/prebuilt/business-card)
- Azure retirement dates: v2.1 retires 15 Sep 2027 and v2.0 retired 31 Aug 2026. Microsoft's sources conflict on v3.0 (one migration guide says end of support 30 Mar 2029). New development should use v4.0 (2024-11-30). — [Azure update: v2.0 retirement](https://azure.microsoft.com/zh-cn/updates/retirement-azure-ai-document-intelligence-v20-api-will-be-retired-on-31-august-2026/); [Migration guide](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/versioning/migration-guide-overview)
- "OCR or Not? Rethinking Document Information Extraction in the MLLMs Era" (SAP + Stanford, arXiv 2603.02789, 3 Mar 2026). It used about 1,000 internal multilingual business documents and measured key-value F1 (mean of two sets) for image-only / OCR-only / image+OCR input:
  - Gemini 1.5 Pro: 76.8 / 74.1 / 75.6
  - GPT-4o: 70.1 / 72.8 / 73.0
  - Claude 3 Opus: 50.1 / 70.1 / 71.5
  - Pixtral Large: 63.1 / 73.3 / 70.4
  - After prompt and schema refinement, Gemini 1.5 Pro image-only rose to 78.9.
  - Some models (Pixtral, Claude 3.5 Sonnet) scored lower when the image was added to OCR text.
  - Measured cost per page: Gemini 2.5 Flash about 1.4 s and $0.0025; GPT-4o about 2.2 s and $0.006; Claude 3 Opus about 7.0 s and $0.050.
  — [arXiv 2603.02789](https://arxiv.org/html/2603.02789)
- Error taxonomy from the same paper:
  - Look-alike characters confused ("I" vs "1", Latin X vs Greek Χ).
  - Format rewrites ("2" output as "002").
  - Unlabelled fields missed.
  - Adjacent numeric fields misaligned. This error dominated OCR-only input.
  - The authors did not test chain-of-thought, self-reflection or few-shot prompting.
  — [arXiv 2603.02789](https://arxiv.org/html/2603.02789)
- KIE-HVQA ("Seeing is Believing? Mitigating OCR Hallucinations in MLLMs", arXiv 2506.20168, NeurIPS 2025):
  - Described as the first benchmark for OCR hallucination on degraded documents (ID cards and invoices with simulated degradation).
  - It tests whether a model can tell reliable from unreliable visual evidence and declines when a precise answer isn't feasible.
  - A 7B Qwen2.5-VL trained with SFT and then GRPO, using a reward for "self-awareness of visual uncertainty" and refusal, gained +22 points absolute in hallucination-free accuracy over GPT-4o.
  — [arXiv 2506.20168](https://arxiv.org/abs/2506.20168)
- Other KIE benchmarks for MLLMs:
  - UNIKIE-BENCH (arXiv 2602.07038) has constrained-category and open-category tracks.
  - ReceiptBench (ACL 2026) has 10k receipts, and its scoring explicitly penalises hallucinated (false-positive) fields.
  - The Xiaomi-OCR-0 report (arXiv 2609.36136) includes card KIE (ID, bank card, passport), but not business cards.
  — [UNIKIE-BENCH](https://www.arxiv.org/pdf/2602.07038); [ReceiptBench ACL 2026](https://aclanthology.org/2026.acl-long.2135.pdf); [Xiaomi-OCR-0](https://arxiv.org/pdf/2609.36136)
- Sarvam's own table (Sep 2026) gives general document OCR on olmOCR-Bench, overall:
  - Sarvam Vision 2.1: 87.3
  - "Opus 5": 85.1
  - Gemini 3.6 Flash: 82.4
  - "GPT 6 Astra": 81.8
  - Google Cloud Vision: 39.6
  
  On OmniDocBench v1.6 the order is Sarvam 94.97, GPT 6 Astra 93.74, Gemini 3.6 Flash 93.58, Opus 5 92.51, Google Cloud Vision 42.10. These are vendor-reported, and the competitor names are as the page gives them. — [Sarvam Vision 2.1 blog](https://www.sarvam.ai/blogs/sarvam-vision-2-1)
- A competitor-hosted model card (Bodhan) reports a different olmOCR-Bench English subset: Sarvam Vision 84.3 and Chandra OCR 2 85.9. Treat it as adversarial. — [HF bodhan-ai/indic-ocr](https://huggingface.co/bodhan-ai/indic-ocr)

### Inferences
- For cards, read the image directly with a frontier VLM. Running classic OCR alongside it is useful as a cross-check signal rather than as the primary input. Cheap-tier Gemini Flash-class models are about 20x cheaper per page than Opus-class in the 2026 SAP measurement, though the gap varies by model generation.
- The fax/phone, digit-padding and look-alike-character errors above map directly onto phone numbers, GSTINs and emails. Every extracted identifier should pass a deterministic validator (section 5), and a failure should trigger a re-read.
- Hallucination-suppression techniques to apply, inferred from KIE-HVQA's refusal training and ReceiptBench's FP penalty. None of these were measured on cards in the sources:
  - A schema where every field allows `null` or `"unreadable"` plus a per-field confidence.
  - An instruction to abstain rather than guess.
  - Cropping or zooming the card region and re-reading low-confidence fields (a second pass).
  - Self-consistency: N samples, or two different models, agreeing digit by digit.
  - Rejecting any number that fails its checksum or numbering plan.
  - Detecting multiple cards first (count and bounding boxes) and then extracting per crop, to avoid mixing two cards in one image.

### Gaps
- No published business-card-specific accuracy numbers for GPT-5-class, Claude 4.x/5, Gemini 3.x or Qwen-VL were found. No public BCR benchmark was found either.
- No measured hallucination rates on blurry, angled or thumb-occluded cards were found. A self-built eval is required.
- AWS Textract AnalyzeID/AnalyzeExpense and Google Document AI were not researched this session. Neither is known to have a business-card processor (not verified this session).

## 2. Datasets, benchmarks and synthetic card generation

### Takeaway
There is no maintained public business-card benchmark. Use receipt and form KIE sets for method sanity checks, Indic scene-text sets for script robustness, and build a synthetic plus real held-out card set with augmentation (Augraphy etc.).

### Cited Findings
- Searches returned no public business-card recognition benchmark. Nearby KIE datasets:
  - DocILE: 6.7k annotated business documents plus 100k synthetic.
  - KVP10k: 10,707 annotated images.
  - WildReceipt: 1,768 receipts, 25 classes.
  - SROIE: ICDAR 2019 receipts.
  
  One paper notes that semi-structured business-document datasets are scarce because the content is legally protected or sensitive. — [KVP10k arXiv 2405.00505](https://arxiv.org/pdf/2405.00505); [DocILE arXiv 2302.05658](https://arxiv.org/pdf/2302.05658v1); [KIE literature review arXiv 2408.06345](https://arxiv.org/pdf/2408.06345)
- IndicSTR12 (IIIT Hyderabad, ICDAR 2023):
  - Scene-text recognition in 12 Indian languages, including Tamil and Gujarati.
  - Benchmarked with PARSeq, CRNN and STARNet.
  - Gujarati had fewer than 1,000 real word instances and was augmented.
  
  — [arXiv 2403.08007](https://arxiv.org/abs/2403.08007); [CVIT project page](https://cvit.iiit.ac.in/research/projects/cvit-projects/indicstr)
- Bharat Scene Text Dataset (arXiv 2511.23071):
  - 6,582 scene images and 126,292 words in 11 Indian languages plus English.
  - Tasks: detection, script ID, cropped-word recognition and end-to-end recognition.
  - Code and data are at GitHub Bhashini-IITJ/BharatSceneTextDataset.
  
  — [arXiv 2511.23071](https://arxiv.org/pdf/2511.23071)
- Sarvam Indic OCR Bench is public on Hugging Face as `sarvamai/indic-ocr-bench`. Sources conflict on its size: 20,267 samples across 22 languages at the Feb 2026 launch, against 6,909 samples (6,609 Indic) in the 2.1 description. — [Sarvam Vision blog](https://www.sarvam.ai/blogs/Sarvam-vision); [Sarvam Vision 2.1 blog](https://www.sarvam.ai/blogs/sarvam-vision-2-1); [Analytics Vidhya review](https://www.analyticsvidhya.com/blog/2026/09/sarvam-vision-2-1-review/)
- Augraphy (arXiv 2208.14558, ICDAR 2023) is a Python library for document-image augmentation pipelines that reproduce real-world distortions, for training data and for robustness test sets. The paper versions count 24 and 26 built-in augmentations respectively. Repo: github.com/sparkfish/augraphy. — [arXiv 2208.14558](https://arxiv.org/abs/2208.14558v2); [GitHub](https://github.com/sparkfish/augraphy)

### Inferences
- Recommended synthetic recipe (inferred, not benchmarked):
  1. Render HTML/SVG card templates with Faker-style Indian names, companies, GSTINs (with valid checksums), +91 mobiles and STD landlines, plus Tamil, Gujarati and Devanagari lines in Noto fonts.
  2. Composite the cards onto table or hand backgrounds.
  3. Apply perspective warp, motion and defocus blur, glare, JPEG compression and a thumb-shaped occluder (albumentations/Augraphy).
  4. Keep ground truth exact, so field-level metrics are automatic.
- Synthetic data is best used as an eval stress-test that sweeps degradation levels. Final acceptance still needs a few hundred real consented cards from fairs.

### Gaps
- FUNSD, CORD, XFUND (multilingual FUNSD-style forms, which include no Indic language), SynthTIGER, MLe2e and their current sizes were not verified this session.
- Per-language Tamil and Gujarati accuracy from IndicSTR12 and BSTD was not extracted.

## 3. Indic OCR quality (Tamil, Gujarati, Devanagari) and transliteration

### Takeaway
On Sarvam's own Indic OCR Bench, a specialised Indic model leads. Frontier general models are close on Hindi, weaker on Tamil and much weaker on Gujarati. Google Cloud Vision trails on Gujarati.

### Cited Findings
- Sarvam Indic OCR Bench word accuracy (%), Sarvam Vision 2.1, released 24 Sep 2026. Vendor-reported; the "Opus 5" and "GPT 6 Astra" labels are Sarvam's.

  | Language | Sarvam Vision 2.1 | Gemini 3.6 Flash | Opus 5 | GPT 6 Astra | Google Cloud Vision |
  |---|---|---|---|---|---|
  | Tamil | 87.70 | 84.58 | 80.46 | 80.07 | 78.14 |
  | Gujarati | 88.87 | 83.68 | 70.92 | 70.71 | 64.40 |
  | Hindi | 93.52 | 92.11 | 89.38 | 85.52 | 84.29 |
  | Overall | 87.39 | 79.35 | — | — | 71.76 |

  — [Sarvam Vision 2.1 blog](https://www.sarvam.ai/blogs/sarvam-vision-2-1)
- Bodhan Indic-OCR scored 84.94% overall on the same bench and beat Sarvam on Santhali (68.30 vs 53.91). — [AIM](https://analyticsindiamag.com/ai-news/sarvam-launches-vision-21-with-improved-document-intelligence-across-22-indian-languages); [Analytics Vidhya](https://www.analyticsvidhya.com/blog/2026/09/sarvam-vision-2-1-review/)
- Sarvam Vision 2.1 adds a key-value/form-field "Extract API". The blog does not mention photos or scene text, and it gives no price figures beyond saying the price is lower than at launch. — [Sarvam Vision 2.1 blog](https://www.sarvam.ai/blogs/sarvam-vision-2-1)

### Inferences
- The benchmark is document OCR on scans and pages, not camera photos of glossy cards. Its ranking may not transfer to angled or blurred cards.
- A pragmatic design: use the frontier VLM as the primary reader. When a card contains Tamil or Gujarati text, route the cropped region to an Indic-specialised OCR (Sarvam Vision) as a second opinion. Store a native-script field plus a romanised field.
- Romanisation choice matters for dedup and email drafting: ISO 15919 for a canonical key, or a "popular" spelling for display. Romanised spellings vary ("Patel"/"Pătel", "Srinivasan"/"Shrinivasan"), so match on a phonetic or normalised key.

### Gaps
- Bhashini OCR, AI4Bharat IndicTrans2/IndicXlit transliteration accuracy and Qwen-VL Indic numbers were not researched this session.
- No independent replication of the Sarvam bench numbers was found.

## 4. Entity resolution for contacts

### Takeaway
Use deterministic keys first: normalised E.164 mobile, lowercased email, and GSTIN. Then use probabilistic (Fellegi-Sunter) matching on names and companies within blocks. Bias thresholds hard toward precision, because a false merge silently corrupts a CRM record. No public benchmark gives contact-level false-merge rates, so clerical labelling on your own data is the accepted evaluation route.

### Cited Findings
- Splink (UK Ministry of Justice):
  - Implements the Fellegi-Sunter model, estimating parameters by expectation-maximisation.
  - Runs on Spark, DuckDB and other backends.
  - Documents evaluation of models, links and clusters, including clerical labelling.
  
  — [UK gov: Splink](https://www.gov.uk/government/publications/joined-up-data-in-government-the-future-of-data-linking-methods/splink-mojs-open-source-library-for-probabilistic-record-linkage-at-scale); [PyPI splink](https://pypi.org/pypi/splink/)
- In a German register-census simulation (arXiv 2611.33949), Splink held precision around 99.9% while recall ranged from about 91% to 99% depending on error level and identifier set. The data was synthetic with no duplicates. — [arXiv 2611.33949](https://arxiv.org/pdf/2611.33949)
- Fellegi-Sunter mixture models lose precision as file overlap falls, which produces many false matches. This matters when most trade-fair contacts are new, not already in the CRM. — [Bayesian bipartite matching, arXiv 1601.06630](https://arxiv.org/pdf/1601.06630)
- Precision and recall trade off as thresholds tighten: fewer false merges, more missed matches. — [USPTO 6523019](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6523019)

### Inferences
- Key design for Indian trade-fair contacts:
  - Treat a mobile number (6-9 prefix) as a near-person key.
  - Treat a landline or board number as an organisation key only. Never merge two people because they share a landline.
  - Treat an email at a free-mail domain (gmail, yahoo, rediffmail) as a person key. A corporate domain is an organisation key.
  - GSTIN and PAN are organisation keys. One PAN can carry several GSTINs, one per state, with the 13th character as the registration count.
- Name variation:
  - Initials-first South Indian names ("S. Ramesh" = "Ramesh Subramanian"; the initial is a patronymic or place name).
  - Surname-optional names, honorifics (Shri, Mr, Dr), and spelling variants.
  - Compare with Jaro-Winkler on a normalised token set plus initial-compatibility rules.
- Company normalisation: strip "Pvt Ltd", "Private Limited", "(P) Ltd", "LLP", "& Co", "Enterprises" and "Industries" only for comparison, and keep the original for display.
- People who change company: same mobile with a different company should update the person and keep their history, not create a duplicate. The opposite case, same company and landline with a different mobile, is a different person.
- CRM cost asymmetry: a false merge sends one person's follow-up to another and overwrites data, which is hard to undo. A missed merge causes a duplicate email, which is visible and cheap. So auto-merge only on deterministic keys or very high match weight, and queue the middle band for human review.
- Libraries: Splink (Python, Fellegi-Sunter), dedupe.io (active learning), Zingg (Spark/ML). For a TypeScript agent, run Splink as a sidecar, or implement a small Fellegi-Sunter scorer in TypeScript. Lead lists per fair are small (hundreds to thousands), so blocking on phone, email-domain and company-token suffices.

### Gaps
- No measured false-merge vs missed-merge rates on contact or CRM data were found, and there is no Indian-name ER benchmark.
- Current dedupe.io and Zingg status in 2026 was not checked.

## 5. Indian data validation (phone, GSTIN, PAN, GST/MCA lookups, email)

### Takeaway
Indian mobiles are 10 digits starting with 6-9, and TRAI rejected a move to 11 digits. GSTIN is 2-digit state code + PAN + entity number + "Z" + a Luhn mod-36 check character, so a single OCR digit error is almost always detectable. Live GSTIN lookups go through GSP intermediaries, not a free official REST API.

### Cited Findings
- Mobile numbers on GSM/LTE/NR start with 9, 8, 7 or 6 and have 10 digits. — [Wikipedia: mobile numbering in India](https://en.wikipedia.org/wiki/Mobile_telephone_numbering_in_India)
- TRAI (Feb 2025) "categorically rejected" shifting to an 11-digit mobile plan, so 10 digits continue. — [TRAI PR 09/2025](https://trai.gov.in/sites/default/files/2025-02/PR_No.09of2025.pdf); [Deccan Herald](https://www.deccanherald.com/india/mobile-numbers-remain-10-digit-2466463)
- Landlines are written as an STD code (2-4 digits after the trunk 0, e.g. 022, 0261) plus the subscriber number, for a 10-digit national significant number. A third-party guide suggests the pattern `[1-9]\d{9}` and `+91[6-9]\d{9}` for mobiles. Wikipedia says subscriber numbers are at most 8 digits; the two sources are consistent only if the 10-digit figure includes the STD code. — [sent.dm India guide](https://www.sent.dm/resources/in); [Wikipedia +91](https://Www.Wikipedia.org/wiki/%2B91)
- GSTIN structure (python-stdnum):
  - Positions 1-2: state code. Positions 3-12: PAN. Position 13: registration count for that PAN in the state (1-9 then A-Z, never 0). Position 14: "Z". Position 15: Luhn mod-36 check character over the alphabet `0-9A-Z`.
  - Regex: `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]{3}$`.
  - The state code must be valid, the PAN segment must itself validate, and then the checksum is checked.
  
  — [python-stdnum gstin.py (Debian)](https://sources.debian.org/data/main/p/python-stdnum/2.2-1/stdnum/in_/gstin.py)
- Check-digit method: most sources describe Luhn mod 36. Map characters to 0-35, multiply alternately by factor 1 and 2, reduce each product by summing its base-36 digits (quotient + remainder of /36), and take check = (36 − sum mod 36) mod 36. One blog claims factors of 1 and 3; treat that as wrong and test against python-stdnum. The algorithm is a GSTN system spec, not in the CGST Act. — [GSTIN-Validator (GitHub)](https://github.com/Devil7-Softwares/GSTIN-Validator); [gist implementation](https://gist.github.com/karthikeyan5/f7b28e66ac9617603622491950bda77a); [search summary of validator pages](https://taxclue.in/tools/gstin-validator)
- GST lookups: GSTN exposes basic taxpayer details (legal name, status, registration type, state) through a public "search taxpayer" API accessible via registered GSPs, without taxpayer consent. Example: FinAGG's Common GST Search API at `gsp.finagg.in/basic/gstn/`, with a vendor-issued X-API-Key. Many KYC vendors resell it (Masters India, Cashfree, etc.). Scraping the portal (e.g. Apify actors) is fragile and may breach portal terms. — [Ginesys blog](https://www.ginesys.in/blog/gst-public-api-empowering-taxpayers-real-time-compliance-and-data-accuracy); [FinAGG GSP portal](https://developer.gsp.finagg.in/); [Cashfree GST verification](https://www.cashfree.com/gst-verification/)
- MCA company data (CIN, directors, status) is available mainly through commercial wrappers over MCA records, such as Infyner and Microvista. No official MCA developer API was found. — [Infyner APIs](https://www.infyner.com/apis); [Microvista KYC](https://www.microvistatech.com/kyc)

### Inferences
- PAN structure: 5 letters + 4 digits + 1 letter, where the 4th letter is the holder type (P individual, C company, F firm, etc.). This is consistent with the GSTIN regex above. PAN has no public check digit, so only format can be validated.
- libphonenumber-js (not verified this session): India metadata classifies numbers into MOBILE / FIXED_LINE / FIXED_LINE_OR_MOBILE by range. The "max" metadata is needed for accurate type detection; "min" metadata only checks length. Normalise card text like "+91-98XXX XXXXX", "098XXXXXXXX" and "0261-2XXXXXX" to E.164. Treat a 10-digit number with a 6-9 leading digit as mobile, and anything with an STD prefix as landline.
- Use a GSTIN checksum failure as a hallucination detector: re-read the card crop. Use the GSP lookup's legal name to enrich and normalise the company name.
- Email validation: syntax check, then a DNS MX lookup (Node `dns.promises.resolveMx`), then a disposable or free-mail domain flag. Avoid SMTP RCPT probing, which is unreliable and can harm sender reputation (general practice, not sourced here).

### Gaps
- Exact libphonenumber India range metadata and any 2025-26 TRAI landline renumbering (e.g. the proposed move to a 10-digit closed landline plan) were not verified.
- Official GSTN API terms and pricing were not found.

## 6. Hinglish / Indian-language speech-to-text

### Takeaway
Sarvam Saaras v3 (Feb 2026) is the most-cited Indic STT, with about 19% WER on IndicVoices (vendor-reported). Independent Hinglish numbers are sparse and depend heavily on script normalisation. Plain Whisper-large-v3 is weak on code-mixed speech (about 30% WER), while Hinglish fine-tunes reach about 14%.

### Cited Findings
- Sarvam Saaras v3 (announced 11 Feb 2026):
  - WER about 19% on IndicVoices overall, and 19.31% on the top-10 languages. Saaras v2.5 was about 22%.
  - Covers 22 scheduled languages plus English, trained on 1M+ hours.
  - Includes diarization (batch and real-time) and a streaming WebSocket. "Realtime Fast" targets under 150 ms to first token (listed as coming soon).
  - Claims a margin over GPT-4o Transcribe, Gemini 3 Pro, Deepgram Nova-3 and Scribe v2, with no figures given. No code-mix WER is published.
  - Pricing is given only as "as low as ₹3/min" for the end-to-end voice agent.
  
  — [Sarvam: Introducing Saaras V3](https://sarvam.ai/blogs/asr); [Business Standard](https://business-standard.com/technology/tech-news/saaras-v3-beats-gemini-gpt-4o-on-indian-speech-benchmarks-says-sarvam-ai-126021200384_1.html)
- Sarvam's STT product page lists free signup credits, then Rs 1.5/min (date not verified). Model versions are in flux: an AWS Marketplace listing names Saaras v3.1, and the docs reference `saaras:v4`. Confirm the current model ID in the docs. — [Sarvam STT page](https://www.sarvam.ai/speech-to-text); [Sarvam docs: Saaras](https://docs.sarvam.ai/api-reference-docs/getting-started/models/saaras); [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-6a2ei6d2iimli)
- Trelis whisper-hinglish (a Whisper-large-v3 fine-tune, self-reported):
  - 13.67 WER on code-switched CoSHE-500, against 29.74 for base Whisper-large-v3.
  - Hindi Common Voice 12.86; FLEURS 12.57.
  - The author warns that Whisper's default normaliser strips matras and inflates Devanagari WER, so cross-paper WERs aren't comparable.
  
  — [HF Trelis/whisper-hinglish-preview](https://huggingface.co/Trelis/whisper-hinglish-preview)
- Deepgram (blog, 28 May 2026): across models, Hinglish WER ranges from 26.97% to 69.53% on identical test audio (citing SwitchLingua). No per-model Nova-3 figure is given. Hinglish has no standard script, so Deepgram suggests a transliteration step after transcription if you need consistent romanised output. — [Deepgram blog](https://deepgram.com/blog/hinglish-voice-ai-speech-recognition.md)
- AI4Bharat IndicConformer-600M scored 26.24-26.78% tcpWER (speaker-attributed) on code-switched doctor-patient conversations in the DASHA paper (arXiv 2603.06373). This is not comparable to plain WER. — [arXiv 2603.06373](https://arxiv.org/pdf/2603.06373)
- LAHAJA (arXiv 2408.11440) is a multi-accent Hindi ASR benchmark. A clinical study (arXiv 2512.10967) found systems that are competitive on Indian English fail on code-mixed or vernacular speech. — [LAHAJA](https://arxiv.org/pdf/2408.11440); [arXiv 2512.10967](https://www.arxiv.org/pdf/2512.10967)

### Inferences
- For voice notes, the facts that matter are names, company names, numbers and commitments ("Thursday ko sample bhejna hai"). WER understates the problem, so evaluate entity-level accuracy instead (name, number and date recall).
- Ask STT for romanised or codemix output so English product terms stay in Latin script. Spoken digits ("nau aath…") should be normalised and cross-checked against card numbers, never trusted alone.
- Always normalise both script and punctuation before computing WER, and report WER and CER.

### Gaps
- Independent head-to-head Hinglish WER for Saaras v3, GPT-4o-transcribe, Gemini, Deepgram Nova-3 and Google Chirp 3 on the same set was not found.
- Google Chirp Indic support and current Sarvam per-minute STT pricing for Dec 2026 were not verified.

## 7. Evaluating the pipeline

### Takeaway
Measure field-level accuracy (exact match after normalisation, plus normalised edit distance or ANLS for free-text fields), a separate hallucination rate (fields filled that should be null), dedup pairwise precision and recall, and STT entity accuracy. Use LLM-as-judge only for drafted emails, with rubric scoring.

### Cited Findings
- SAP's study scored key-value F1 from precision and recall over extracted pairs, and used an LLM for hierarchical error classification. — [arXiv 2603.02789](https://arxiv.org/html/2603.02789)
- ReceiptBench explicitly penalises hallucinated fields (false positives), and KIE-HVQA scores "hallucination-free accuracy", rewarding correct refusal. — [ReceiptBench](https://aclanthology.org/2026.acl-long.2135.pdf); [arXiv 2506.20168](https://arxiv.org/abs/2506.20168)
- Sprinklr's ViLD argues that academic VLM benchmarks (MME, POPE) don't evaluate structured or open-ended outputs well, which motivates task-specific evals. — [arXiv 2509.06994](https://www.arxiv.org/pdf/2509.06994)
- Splink recommends clerical labelling of sampled pairs to evaluate links and clusters. — [UK gov: Splink](https://www.gov.uk/government/publications/joined-up-data-in-government-the-future-of-data-linking-methods/splink-mojs-open-source-library-for-probabilistic-record-linkage-at-scale)

### Inferences
- Suggested metric set:
  - Per field, report exact match after canonicalisation (E.164 phone, lowercased email, uppercased GSTIN) and ANLS or normalised Levenshtein for name, title and address. ANLS was introduced in ST-VQA, arXiv 1905.13648 (not verified this session).
  - Report the hallucination rate as fields asserted where the ground truth is unreadable or absent, separately from omissions. Abstaining correctly should score as a success.
  - Report results by degradation bucket (blur, angle, occlusion, script) from the synthetic sweep.
  - For dedup, report pairwise precision and recall and the false-merge count per 1,000 contacts.
  - For STT, report WER and CER plus entity recall.
  - For emails, use an LLM-as-judge with a fixed rubric (factual grounding to card and voice note, no invented commitments, tone, language). Calibrate the judge against a few dozen human labels, and use a different model family than the drafter.
- Run evals as a regression suite in CI with fixed seeds and pinned model IDs, because provider models change silently.

### Gaps
- No published eval of an end-to-end card plus voice to CRM agent was found.
- LLM-judge agreement rates for sales-email quality were not researched.
