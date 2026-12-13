# Datasets and synthetic-data tools for the trade-fair follow-up agent

Research date: 11 Dec 2026. Nothing has been downloaded; this is research only.
Verification key:
- **[V]**: I opened the page or queried the HF/GitHub API on 11 Dec 2026. The licence, size or file list shown comes from that check.
- **[S]**: secondary source (a paper, search snippet or mirror). Re-check it before relying on it.
- **[K]**: from prior knowledge, not re-checked today.

"HF size" is the repo storage figure the HF API reports. It can include history, so the real download can be smaller.

**Headline finding:** I found no open, commercially usable, field-annotated business-card dataset, and none at all with Indian or Indic cards. Every candidate is one of three things: a small Roboflow set with bounding boxes only (real people's cards), a paid collection, or a gated Chinese set. **The training data for the card extractor has to be synthetic.** Render fictional Indian cards with Faker en_IN/hi_IN/ta_IN/gu_IN, Noto fonts and Augraphy-style degradation, then evaluate on a small hand-photographed set of printed fictional cards. Use KIE-HVQA as the external abstention benchmark.

---

## 1. Business-card / key-information-extraction (KIE) images

| Name | Link | Contents | Size / download | Langs | Licence | Use | Caveats |
|---|---|---|---|---|---|---|---|
| **KIE-HVQA** (NeurIPS 2025 main) | https://huggingface.co/datasets/bytedance-research/KIE-HVQA ; paper https://arxiv.org/abs/2506.20168 | Degraded ID cards and invoices with blur, low contrast, occlusion-like damage. Q&A where the correct answer can be "unreadable". Repo has `kie_hocr.jsonl`, `eval.py`, `infer_qwen.py` | **[V]** ~430 PNGs + 143 KB jsonl, **582 MB** | en (some zh) | **[V] CC BY 4.0** (data), Apache-2.0 (code) | **Eval** (abstention). Do not train on it | Test-only. Built on OCRBench + WildReceipt. ID-card faces/fields may be real-looking. The paper's method is GRPO RL on Qwen2.5-VL-7B (+28% hallucination-free accuracy vs GPT-4o), too heavy for 1.5 days, but the eval script is reusable |
| **ReceiptBench** (ACL 2026) | https://huggingface.co/datasets/T0rl/ReceiptBench ; https://github.com/wwwT0ri/ReceiptBench ; https://arxiv.org/abs/2605.22413 | 10,656 real receipts (taxi invoices, ferry tickets, hotel bills), 19 fields in 4 capability groups | **[V]** `ReceiptBench_image_v1.zip` **5.18 GB** + json 10 MB | multi | **[V] MIT** (HF card) | Optional **eval** of general KIE vs frontier APIs | Large. Receipts, not cards. Real-world receipts may contain merchant/person data. MIT on photos of third-party docs is the authors' claim |
| **CORD v2** | https://huggingface.co/datasets/naver-clova-ix/cord-v2 | 1,000 Indonesian receipts with nested JSON parse (Donut format) | **[V]** 800/100/100 splits. Parquet; HF storage ~2.3 GB (page) | id/en | **[V] CC BY 4.0** | Format/pipeline smoke test; a little KIE warm-up | Receipts. Indonesian menu items. Not needed for cards |
| **SROIE** (ICDAR 2019) | mirror https://huggingface.co/datasets/darentang/sroie ; RRC https://rrc.cvc.uab.es/?ch=13 | 626 train / 347 test scanned receipts. Company, date, address, total | ~ <1 GB **[K]** | en (Malaysia) | **Unclear**: RRC terms, research use; HF mirror has no licence tag **[V]** | Skip, or eval only | Licence ambiguity, scanned not photographed |
| **FUNSD** | https://guillaumejaume.github.io/FUNSD/ ; https://huggingface.co/datasets/nielsr/funsd | 199 noisy scanned forms, entity linking | ~20 MB **[K]** | en | **Non-commercial research/education** **[K]** | Skip | NC licence |
| **XFUND** | https://github.com/doc-analysis/XFUND | Forms in 7 languages (zh, ja, es, fr, it, de, pt), key-value | ~94k annotations **[V]** | 7 (no Indic) | **[V] CC BY-NC-SA 4.0** | **Do not use** | NC + share-alike. No Indic |
| **WildReceipt** | https://huggingface.co/datasets/jinhybr/WildReceipt ; paper https://arxiv.org/abs/2103.14470 | 1,768 receipt photos "in the wild", 25 key classes | ~ few hundred MB **[K]** | en | **Not stated** (HF mirror no tag **[V]**) | Skip, or photo-degradation reference only | Licence unclear |
| **DocILE** | https://github.com/rossumai/docile , https://docile.rossum.ai | 6.7k annotated business docs + 100k synthetic + ~1M unlabeled | tens of GB **[K]** | en mostly | Code MIT **[V]**. Data behind a token with dataset-specific terms **[V]** | **Avoid** for a hackathon | Token-gated. Research terms |
| **KVP10k** (IBM) | https://huggingface.co/datasets/ibm/KVP10k | ~10.7k business-document pages, open-key KV pairs | **[V]** 48.3k/5.26k annotation rows. **Images not included**; you fetch PDFs from `image_url` | en | **[V] CDLA-Permissive-2.0** | Optional KV-pair pretraining | Link rot. Download pipeline needed. Overkill for 1.5 days |
| **SynthDoG data (Donut)** | https://github.com/clovaai/donut ; https://huggingface.co/datasets/naver-clova-ix/synthdog-en | 0.5M synthetic doc images per language (en/ja/ko/zh) | 10K–100K rows per HF card **[V]** | en, zh, ja, ko | Code **MIT [V]**. HF dataset card has no licence field **[V]** | Generator is useful (see section 4). The data itself, no | Backgrounds come from ImageNet (non-commercial terms). Swap the backgrounds if you reuse the generator |
| **Roboflow "business card" projects** | e.g. https://universe.roboflow.com/first-9kwz3/business-card-sg7cv | A few hundred card photos with boxes for name/company/phone/email/website | small | mostly en | CC BY 4.0 (per project page **[S]**) | At most, a few real-world-looking eval photos for layout detection | **Real people's cards (personal data)**. Boxes, not transcriptions. **Do not use for test people** |
| **Datacluster Labs "Visiting card" (Hindi-English)** | https://universe.roboflow.com/datacluster-labs-agryi/visiting-card | 500+ Indian visiting/ID card images | — | hi/en | Sample free, full set **paid** **[S]** | Don't | Real people, paid |
| **longmaodata/Chinese-Card-OCR** | https://huggingface.co/datasets/longmaodata/Chinese-Card-OCR | Chinese business cards (名片) | — | zh | Gated, accept licence **[S]** | Don't | Commercial vendor sample, real data |
| leixiang25 "business cards" | https://huggingface.co/datasets/leixiang25/24679-hw1-tabular-business-cards | Counts/attributes only, no field text **[S]** | tiny | — | — | No | Not usable for KIE |

**Takeaway:** build a synthetic Indian card set (section 4) for training, and set aside ~50–100 photographed prints of fictional cards for evaluation. KIE-HVQA is the external abstention eval. ReceiptBench and CORD are optional "general KIE" sanity checks.

---

## 2. Abstention / OCR-hallucination ("say null when unreadable")

There is still **no large public training set** of "unreadable → refuse" OCR pairs. The best public eval is KIE-HVQA. Training data is easiest to make yourself with occlusion augmentation plus a label policy.

| Item | Link | What it gives | Licence | Use |
|---|---|---|---|---|
| **KIE-HVQA** | see section 1 | Degraded-doc Q&A where hallucination is scored | CC BY 4.0 **[V]** | Eval. Report "hallucination-free accuracy" next to field accuracy |
| Paper: *Seeing is Believing?* (NeurIPS 2025) | https://arxiv.org/abs/2506.20168 | Recipe: GRPO with a reward that credits "can't see" answers, using Qwen2.5-VL-7B | — | Borrow the **reward/label idea** for SFT: target `null` plus a reason |
| Paper: *Reading Between the Lines* (latent probes for OCR abstention) | https://arxiv.org/abs/2511.19806 | Shows self-consistency/semantic entropy work poorly for character-level OCR. Probes hidden states instead | — | Optional backup if SFT abstention is weak: a linear probe on Qwen hidden states |
| Paper: *Risk-controlled generative OCR* (GRC) | https://arxiv.org/abs/2603.19790 ; code https://github.com/phare111/GRC | Model-agnostic accept/abstain controller for frozen VLM OCR | see repo | Post-hoc abstention layer, e.g. for the frontier-API comparison |
| R-Tuning (refusal-aware instruction tuning) | https://arxiv.org/abs/2311.09677 | Recipe for teaching "I don't know" by splitting training data by model correctness | — | Conceptual. Same idea as mixing occluded samples with null targets |
| **Random Erasing** / **Cutout** | https://arxiv.org/abs/1708.04896 ; https://arxiv.org/abs/1708.04552 | Occlusion augmentation | — | Base of the "thumb over digits" augmentation |
| Albumentations `CoarseDropout`, `GridDropout`, `RandomSunFlare`, `MotionBlur`, `Perspective` | https://github.com/albumentations-team/albumentations (archived, MIT) | Ready-made transforms | MIT (≤ 2.0.x), see section 4 caveat | Occlusion, glare, blur, angle |
| Augraphy | https://github.com/sparkfish/augraphy | Document-specific degradations (LightingGradient, ShadowCast, BadPhotoCopy, InkBleed, Folding) | **[V] MIT** | Glare/shadow/print realism |

**Practical abstention recipe** (fits in about half a day):
1. Render each synthetic card with its ground-truth JSON. Record the pixel bbox of every field, and of every digit within the phone/GST fields, at render time.
2. On about 30–40% of samples, paste an occluder (skin-tone ellipse or a hand/thumb PNG with alpha), apply a local glare blob (`RandomSunFlare` or a radial white gradient), or apply heavy local blur over a chosen bbox.
3. **Label policy:** if any character of a field is covered or unreadable (check with the bbox overlap ratio, e.g. >15% of any digit), the target for that field is `null`, optionally with `"unreadable_fields": ["phone_2"]`. Never put the true value in the target.
4. Keep ~50% clean samples so the model doesn't learn to over-abstain. Track **coverage vs accuracy** (selective-prediction curve) on the eval set.
5. Hard negatives: slight blur that leaves the field still readable keeps the true label. This stops the model treating "any blur" as abstain.

---

## 3. Indic scene / document text (Tamil, Gujarati, Hindi lines on cards)

| Name | Link | Contents | Size | Langs | Licence | Use | Caveats |
|---|---|---|---|---|---|---|---|
| **Sarvam indic-ocr-bench** | https://huggingface.co/datasets/sarvamai/indic-ocr-bench | Text-block crops from document pages with GT transcription, in parquet | **[V]** test 6,909 + `small_representative` 1,173. ~732 MB (page). HF storage 4.1 GB incl. history | 22 scheduled langs + en | **[V] Apache-2.0**, not gated | **Eval**: measure Qwen2.5-VL's raw ta/gu/hi reading before and after LoRA. Use the 1,173 small split | Document crops, not photos of cards. Sarvam's numbers are self-reported |
| **Bharat Scene Text Dataset (BSTD)** | https://github.com/Bhashini-IITJ/BharatSceneTextDataset ; paper https://arxiv.org/abs/2511.23071 ; https://vl2g.github.io/projects/IndicPhotoOCR/ | 6,582 scene images, 126,292 word boxes. Cropped-word recognition, detection and script-ID tasks | **[V]** detection.zip **~17 GB**. recognition.zip size unstated (Google Drive) | 11 Indic + en | **[V]** repo Apache-2.0. **Images from Wikimedia Commons, CC BY-SA 4.0** | Optional: cropped-word recognition eval for ta/gu/hi | Scene text (signboards), not print. SA obligations on redistributed images. Google Drive downloads are slow |
| **IndicSTR12** (ICDAR 2023) | https://ilocr.iiit.ac.in/dataset/34 (per-language pages) ; https://arxiv.org/abs/2403.08007 | 27k+ real scene word images (≥1k per language) + synthetic counterpart | small per language | 12 Indic | CC BY 4.0 on ILOCR pages **[S]** (paper PDF is CC BY-NC-ND, which covers the paper only) | Optional word-recognition eval | **Login required**. Check `data_license.doc` |
| ICDAR MLT-2019 / RRC | https://rrc.cvc.uab.es/?ch=15 | Multilingual scene text incl. Bangla, Hindi | ~ several GB | 10 scripts | Registration, research use **[K]** | Skip | Licence + registration |
| MLe2e | (2016, Gómez & Karatzas) | Multilingual end-to-end scene text: Latin, Chinese, Kannada, Hangul | small | 4 scripts | research **[K]** | **Skip**: only Kannada is Indic. Stale | — |
| **Naamapadam** (AI4Bharat NER) | https://huggingface.co/datasets/ai4bharat/naamapadam | NER-tagged sentences with PER/ORG/LOC in native script | 1M–10M rows **[V]** | as, bn, **gu**, **hi**, kn, ml, mr, or, pa, **ta**, te **[V]** | **[V] CC0-1.0** | **Synthesis source**: harvest native-script ORG and LOC strings to render the Tamil/Gujarati/Hindi lines on fake cards | PER entities are real public figures from news. Use ORG/LOC only, or recombine name parts |
| **Aksharantar** (AI4Bharat) | https://huggingface.co/datasets/ai4bharat/Aksharantar | 26M romanised↔native transliteration pairs, many of them names | large; per-language zips | 21 Indic | HF tag "cc" **[V]** (AI4Bharat states CC BY 4.0 **[K]**) | Render the **same company name in Latin + native script** (common on Indian cards). Source of name-spelling variants for dedup (section 5) | Pull only ta/gu/hi files |
| IndicCorp v2 | https://huggingface.co/datasets/ai4bharat/IndicCorpV2 | Monolingual Indic news text | 100M–1B rows **[V]** | 23 | No licence tag on HF **[V]** (AI4Bharat says CC0 **[K]**) | Taglines/address text if needed | Huge. Don't download whole. Naamapadam is enough |
| **Google Noto fonts** | https://github.com/notofonts/notofonts.github.io ; https://fonts.google.com/noto | Noto Sans/Serif Devanagari, Tamil, Gujarati (+ Latin) | each family ~0.2–2 MB | all | **SIL OFL 1.1** (repo Apache-2.0 **[V]**) | Rendering | Get from Google Fonts per family, not the 1.5 GB repo |
| Google Fonts (other Indic families) | https://github.com/google/fonts | Hind, Mukta, Baloo 2, Tiro, Mukta Malar, Hind Vadodara (Gujarati), Catamaran (Tamil), etc. | per font ~MB | many | OFL (mostly) | Font variety. Card-like display fonts reduce overfitting to Noto | Download individual families only |

**Rendering caveat:** Pillow only shapes Indic conjuncts and matras correctly when built with **libraqm** (`brew install libraqm`, then check `PIL.features.check('raqm')`). Without it, Tamil/Devanagari/Gujarati render broken, and the model learns garbage. You can render via HTML/CSS in headless Chromium instead (Playwright). That also makes card layouts much easier.

---

## 4. Synthetic card generation tooling

| Tool / data | Link | What it does | Licence | Notes |
|---|---|---|---|---|
| **Faker** (`en_IN`, `hi_IN`, `ta_IN`, `gu_IN`) | https://github.com/joke2k/faker | Names, addresses, cities, states, pincodes | MIT | **[V]** en_IN has person, address and phone providers, but **no company provider**. `pincode_in_state("TN")` gives state-consistent pincodes. **Phone formats are just `+91##########` / `0##########` / random digits**, so write your own: mobile = `[6-9]` + 9 digits. Landline = `0` + STD + number. hi_IN/ta_IN/gu_IN have native-script person names **[V]**. bn_IN does not exist **[V]** |
| **Nemotron-Personas-India** (NVIDIA) | https://huggingface.co/datasets/nvidia/Nemotron-Personas-India | Fully synthetic Indian personas (occupation, region, demographics). en + hi (Deva & Latin) variants | **[V] CC BY 4.0** | Big (HF ~19 GB total). Load a single config/parquet shard. Good for realistic occupations/designations ("Proprietor", "Export Manager") and region mixes. Fictional by construction. Sources disagree on whether the en_IN variant has name fields, so check |
| Indian names list: `swami93/indian-names-1.5M` | https://huggingface.co/datasets/swami93/indian-names-1.5M | 1.5M Indian name strings | **[V] MIT**, ~1 MB | Provenance not documented. **Recombine first/last randomly** so no generated full name is a real person's |
| `indian-names` (ByteBaker) | https://github.com/ByteBaker/indian-names | First male/female + last names lists | BSD-3 **[S]** | Tiny alternative |
| naampy / pranaam | https://appeler.github.io/naampy/ | Name→gender/religion stats from electoral rolls | MIT | **Avoid as a name source**: derived from real electoral rolls. Not needed |
| **Pincode directory** (Dept of Posts via OGD) | https://data.gov.in/catalog/all-india-pincode-directory-through-webservice ; mirror https://github.com/saravanakumargn/All-India-Pincode-Directory | ~155k post offices → pincode, district, state | **GODL-India** (commercial use with attribution **[S]**) | ~20 MB CSV. data.gov.in was reported intermittently down in Oct 2026 **[S]**, so the GitHub mirror is a fallback. Lets addresses be internally consistent (city ↔ pincode ↔ STD code ↔ GST state) |
| **STD codes** | Wikipedia "List of dialling codes in India" ; BSNL lists | City → STD code | Wikipedia CC BY-SA | ~ a few hundred rows matter. Just hand-curate the top 60 trade cities |
| **GST state codes** | GST portal / CBIC (state code table 01–38) | 2-digit state code prefix of GSTIN | Public government info | 38 rows, so hard-code. GSTIN = state(2) + PAN(10) + entity(1) + `Z` + checksum(1). Generate **valid-checksum but fake PANs** |
| Company names | Synthesize: `{surname/deity/place} + {Industries/Exports/Polymers/Textiles/Engineering} + {Pvt Ltd/LLP/& Co}`. ORG strings from Naamapadam | — | — | Don't sample MCA names (real companies) for test people. Use MCA only for class priors (section 10) |
| **Augraphy** | https://github.com/sparkfish/augraphy | Paper/print/photo degradations: shadows, lighting gradients, folds, ink bleed, low-ink | **[V] MIT** | Best single tool for "card photographed at a booth" |
| **Albumentations** | https://github.com/albumentations-team/albumentations | Geometric + photometric: Perspective, MotionBlur, GaussNoise, RandomSunFlare, CoarseDropout, ImageCompression | **MIT, but repo archived July 2025** **[S]**. Successor **AlbumentationsX is AGPL-3.0 / commercial dual-licence** **[S]** | **Pin `albumentations<=2.0.8` (MIT)**. Don't pull AlbumentationsX into a product without reading the AGPL terms |
| **SynthTIGER** | https://github.com/clovaai/synthtiger | Synthetic text-line images (STR training), font/colour/style pipelines | **[V] MIT** | Use if you want extra word-crop data for Indic lines. Probably unnecessary |
| **SynthDoG** | https://github.com/clovaai/donut (synthdog/) | Full-document synthetic generator (layout + text + background) | **[V] MIT** | Can generate card-like layouts, but HTML templates are faster to make card-specific. Replace ImageNet backgrounds with your own photos (table/booth textures) |
| **TextRecognitionDataGenerator (TRDG)** | https://github.com/Belval/TextRecognitionDataGenerator | Word/line image generator, any font | **[V] MIT** (active, pushed Nov 2026) | Needs libraqm for Indic shaping |
| **Playwright + HTML/CSS card templates** | https://playwright.dev | Render 10–20 card templates (logo block, bilingual name, multiple phones, GSTIN, address) to PNG with exact field bboxes via `getBoundingClientRect()` | Apache-2.0 | **Recommended renderer**: correct Indic shaping via HarfBuzz, plus free bboxes for occlusion labels |
| Background/hand overlays | Your own phone photos of tables, lanyards, thumbs | — | yours | Avoid scraped stock images. 20 personal photos are enough |

**Fictional-data hygiene:** emails `@example.com` / `*.test` domains, websites `*.example`. Phone numbers can't be guaranteed unallocated in India (there is no reserved fictional range like the US 555-01xx), so **never dial, SMS or email any generated contact**. Watermark the dataset README as fictional. Optionally use a recognisable pattern (e.g. last 4 digits `0000–0999`) so test data is easy to spot.

---

## 5. Entity resolution / record linkage (contact dedup)

| Name | Link | Contents | Size | Licence | Use | Caveats |
|---|---|---|---|---|---|---|
| **Febrl 1–4** | `recordlinkage.datasets.load_febrl1..4()` (https://github.com/J535D165/recordlinkage, **[V] BSD-3**) ; also `splink.datasets.splink_datasets.febrl3/febrl4` (https://github.com/moj-analytical-services/splink, **[V] MIT**) | **Synthetic** Australian person records with typos, swaps and missing values, plus true match IDs | 1k–10k records. Ships inside the pip package (KB–MB) | BSD-3 / MIT packages. Febrl data is synthetic | **Eval** of the dedup pipeline's fuzzy name/address/phone matching. Zero download | Australian names/addresses. Phone/email fields absent or weak |
| Splink `fake_1000` | `splink_datasets.fake_1000` | 1,000 synthetic person records with clusters | tiny | MIT | Quick smoke test | — |
| **Leipzig benchmarks**: DBLP-ACM, DBLP-Scholar, Abt-Buy, Amazon-Google | https://dbs.uni-leipzig.de/research/projects/benchmark-datasets-for-entity-resolution | Bibliographic and product matching pairs | MBs | Research use, widely redistributed **[K]** | Compare to published ER baselines if needed | Not contact data. Low relevance |
| **DeepMatcher / Magellan** (Walmart-Amazon, iTunes-Amazon, Company, dirty variants) | https://github.com/anhaidgroup/deepmatcher/blob/master/Datasets.md (**[V]** repo BSD-3) | Labelled match/non-match pairs. "Company" set = company-name matching | MBs | Per-dataset, research **[K]** | The **Company** set is the closest to dedup of business names | Product-centric otherwise |
| **WDC Products** | https://webdatacommons.org/largescaleproductcorpus/wdc-products/ ; https://arxiv.org/abs/2301.09521 | 11,715 product offers / 2,162 entities, 27 variants by corner-case ratio | small | not stated in what I found **[S]** | Skip | Product matching. Not relevant to contacts |
| **Aksharantar** | section 3 | Romanised↔native name pairs | — | CC BY 4.0 **[K]** | Build Indian **name-variant pairs** (e.g. "Ramesh Patel" / "રમેશ પટેલ" / "R. Patel"). Seed transliteration-aware matching | — |
| North Carolina voter / real-person ER sets | — | Real people | — | — | **Do not use**: real personal data | — |

**Practical plan:** generate your own Indian dedup eval set. From each fictional contact, derive 2–4 variants: initials ("R. K. Sharma"), honorifics ("Mr./Shri"), transliteration variants (Aksharantar), +91 vs 0-prefixed vs spaced phones, a personal Gmail vs a company email, "Pvt Ltd" vs "Private Limited", a typo from OCR noise, and a different person at the same company (hard negative). Use Febrl as a sanity eval that the matcher isn't overfit to your own generator.

---

## 6. Temporal expressions / date normalisation ("quote by 15th", "call Tue", "agle hafte")

| Name | Link | Contents | Licence | Use | Caveats |
|---|---|---|---|---|---|
| TempEval-3 (TBAQ-cleaned + platinum test) | https://www.cs.york.ac.uk/semeval-2013/task1/ (archived) ; TimeBank 1.2 is **LDC2006T08** | English TIMEX3 annotations, news | TimeBank via LDC = **LDC licence (not free)**. TempEval-3 platinum widely redistributed **[K]** | Reference only | News prose, not sales notes. Low payoff |
| **NTX** (multilingual temporal + numeric extraction & normalisation) | https://arxiv.org/abs/2303.18103 ; data aka.ms/NTX | 14 languages **incl. Hindi** | public per paper **[S]** (check licence) | Small Hindi eval of normalisation | Devanagari Hindi, not romanised Hinglish |
| Hindi TimeBank (LREC/ISA 2020) | https://aclanthology.org/2020.isa-1.2/ | 1,000 Hindi articles, ~2k TIMEX | availability unclear **[S]** | Skip | Not on HF |
| ILTIMEX2012 | ACM TALLIP 2015 | 300 Hindi news docs | unclear | Skip | — |
| **Hinglish-TOP** (Google) | https://github.com/google-research-datasets/Hinglish-TOP-Dataset | **[V]** 10k human-annotated **code-switched** task-oriented utterances + 170k generated (CST5). Derived from TOPv2, whose domains include **reminder, event, timer** with date/time slots | **[V] Apache-2.0** | **Best fit.** Mine reminder/event utterances ("kal 5 baje remind karna") as extra test cases for commitment + date extraction. Few-shot exemplars | Slots are spans, not normalised ISO dates. You still normalise |
| **MASSIVE** (hi-IN) | https://huggingface.co/datasets/AmazonScience/massive | 1M utterances, 51 langs, intents incl. `calendar_set`, `alarm_set`, date/time slots | **[V] CC BY 4.0** | Hindi (Devanagari) date-slot examples | Not code-mixed |
| Tools: `dateparser` (BSD-3, has Hindi), Duckling (BSD, rule-based), HeidelTime (**GPL-3**) | https://github.com/scrapinghub/dateparser ; https://github.com/facebook/duckling | Normalisers | — | Use **LLM for extraction → deterministic normaliser** with an explicit anchor date (the fair date) | HeidelTime GPL, so keep it out of shipped code |

**Recommendation:** no public Hinglish temporal set fits sales notes. Hand-write and LLM-generate **~150–300 Hinglish commitment snippets** with gold ISO dates relative to a fixed anchor (e.g. "fair day = Thu 2026-12-10"). Cover "15th tak quote bhejna", "Tue ko call", "next week", "Diwali ke baad", "month end", "parso", plus ambiguous ones that should return a range or null. Seed phrasing from Hinglish-TOP reminder utterances.

---

## 7. Hinglish / Indian speech (voice notes)

| Name | Link | Contents | Size | Licence | Use | Caveats |
|---|---|---|---|---|---|---|
| **MUCS 2021 Hindi-English** (OpenSLR 104) | https://www.openslr.org/104 | Code-switched Hindi-English (spoken tutorials), 16 kHz | **[S]** train 89.9 h / **7.3 GB**, test 5.2 h / **443 MB** | **CC BY-SA 4.0** **[S]** | **Eval**: download **test only (443 MB)**. Hinglish WER for whichever ASR you use | Tutorial-lecture domain. Share-alike on derivatives of the data |
| **Svarah** (AI4Bharat) | https://huggingface.co/datasets/ai4bharat/Svarah | Indian-accented English, 117 speakers, 65 districts. Read + conversational incl. ordering/payments | **[V]** 9.6 h, ~**1.1 GB** | **[V] CC BY 4.0**, gated (accept terms) | **Eval** for English-heavy voice notes | — |
| **Lahaja** (AI4Bharat) | https://huggingface.co/datasets/ai4bharat/Lahaja | Hindi ASR test set with wide accent/dialect coverage | 1K–10K utterances **[V]** | **[V] MIT**, gated (auto) | **Eval** for Hindi-heavy notes | Mostly Devanagari Hindi, not code-mixed |
| Vistaar benchmark | https://github.com/AI4Bharat/vistaar | Bundles Kathbath, Kathbath-Hard, CommonVoice, FLEURS, IndicTTS, MUCS, Gramvaani test sets + eval scripts | per-set zips | **[V] MIT** (models/code). Underlying sets keep their own licences | Ready-made eval harness. Pick Hindi + MUCS | No new code-mixed data beyond MUCS **[V]** |
| Kathbath | https://huggingface.co/datasets/ai4bharat/kathbath | 1,684 h read speech, 12 Indic langs | **[V]** 174 GB total. Hindi subset is a fraction | **[V] CC BY 4.0**, gated | Optional Hindi eval subset | Read speech, monolingual |
| IndicVoices | https://huggingface.co/datasets/ai4bharat/IndicVoices | 23.7k h (11.2k transcribed), 22 langs, natural/extempore speech | **[V]** 745 GB total | **[V] CC BY 4.0**, gated | Hindi **valid/test split only** if anything | Way too big to train on in 1.5 days |
| Shrutilipi | https://huggingface.co/datasets/ai4bharat/Shrutilipi | AIR news radio transcribed, 12 langs | 1M–10M rows **[V]** | **[V] CC BY 4.0**, gated | Skip | News register |
| addyo07/noisy-hinglish-asr | https://huggingface.co/datasets/addyo07/noisy-hinglish-asr | ~28.7k clips / 36.6 h, Hindi/English/Hinglish with desktop noise | 1K–10K **[V]** | **[V] Apache-2.0** | Possible small Hinglish eval | Unknown provenance/speaker consent. Verify before use |
| Trelis/CoSHE-500 | https://huggingface.co/datasets/Trelis/CoSHE-500 | <1k Hindi-English CS eval | small | **[V] CC BY-NC 4.0** | **Do not use** (NC) | — |
| HiACC (2025) | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12329218/ | Hinglish adult & child speech, Zenodo | — | check Zenodo record | Skip | Children's speech, so avoid |
| sonexis-ai Hinglish conversations | HF, gated contact-share | conversational Hinglish | — | vendor terms | Skip | Vendor sample |

**Recommendation:** don't fine-tune ASR. Pick an off-the-shelf model (Sarvam Saarika/Saaras API, or local Whisper-large-v3-turbo / IndicConformer) and evaluate on **MUCS test (443 MB) + Svarah (1.1 GB)**. Record ~20 of your own fictional Hinglish voice notes (team members reading scripted fictional content, with consent) as the project-specific eval.

---

## 8. Hinglish text / NER / intent (note understanding)

| Name | Link | Contents | Licence | Use | Caveats |
|---|---|---|---|---|---|
| **COMI-LINGUA** (IIT Gandhinagar) | https://huggingface.co/datasets/LingoIITGN/COMI-LINGUA ; https://arxiv.org/abs/2503.21670 | **376k** expert-annotated Hinglish instances, Roman + Devanagari. Tasks: LID, matrix-language ID, POS, **NER**, MT | **[V] CC BY 4.0**, 100K–1M rows | NER eval of names/orgs/locations in Hinglish notes. Few-shot exemplars | Social-media/news domain |
| **Hinglish-TOP** | section 6 | Code-switched intent + slots (reminders, events, messaging) | **[V] Apache-2.0** | Intent/slot exemplars for commitments | — |
| LinCE | https://ritual.uh.edu/lince/ ; HF `lince-benchmark/lince` **[V]** exists | 11 corpora: LID, POS, NER, SA for hi-en, es-en, etc. | Per-corpus. **Test labels hidden** (leaderboard) **[K]** | Train/dev for hi-en NER only | Twitter-derived; check terms |
| GLUECoS (Microsoft) | https://github.com/microsoft/GLUECoS | hi-en/es-en benchmark: LID, POS, NER, SA, QA, NLI | Code **[V] MIT**. Some data must be re-fetched from Twitter by ID | Skip | Twitter rehydration is broken in practice |
| findnitai/english-to-hinglish | https://huggingface.co/datasets/findnitai/english-to-hinglish | ~190k en→Hinglish (Roman) pairs | **[V] Apache-2.0** | Generate Hinglish style variants of templated notes | Largely synthetic/MT quality |
| CMU Hinglish DoG | https://huggingface.co/datasets/festvox/cmu_hinglish_dog | Hinglish conversations about movies | **[V] CC BY-SA 3.0 / GFDL** | Style reference only | Share-alike |
| MASSIVE hi-IN | section 6 | Intents/slots | CC BY 4.0 | Hindi intents | Not code-mixed |
| Babelscape/wikineural | HF | Multilingual NER | **[V] CC BY-NC-SA 4.0** | **Do not use** | NC |

**Recommendation:** use a frontier LLM or Qwen for note understanding with a JSON schema. Evaluate on ~100 hand-written fictional Hinglish notes, using COMI-LINGUA NER as an optional generic check.

---

## 9. B2B / sales email drafting and LLM-judge calibration

| Name | Link | Contents | Licence | Use | Caveats |
|---|---|---|---|---|---|
| AESLC (Enron subject lines) | https://huggingface.co/datasets/Yale-LILY/aeslc | ~18k Enron emails + annotated subject lines | **[V] "unknown"** | Subject-line style reference at most | **Enron = real people's emails** (released via FERC). Avoid putting any Enron content in demos/test people |
| Enron corpus (CMU) / HF mirrors (`corbt/enron-emails`, `snoop2head/enron_aeslc_emails`) | https://www.cs.cmu.edu/~enron/ | 500k real emails | No clear licence; public record | **Do not use** for this project | Real personal data, US energy-trading register, irrelevant tone |
| "B2B Cold Email Benchmark Dataset 2026" | https://huggingface.co/datasets/emailmarketingdataset/B2B-Cold-Email-Benchmark-Dataset-2026 | Aggregate campaign stats (reply rates), **not email bodies** | CC BY 4.0 **[S]** | No | Vendor marketing data, self-reported |
| Vendor "B2B contact/email lists" on HF/datahub | various | Contact lists | — | **Never** | Lead-list data = real people's PII |
| **HelpSteer2 / HelpSteer3** (NVIDIA) | https://huggingface.co/datasets/nvidia/HelpSteer2 | Human ratings (helpfulness, correctness, coherence, complexity, verbosity) of responses | CC BY 4.0 **[K]** | Calibrate an LLM judge's rubric scoring against humans (general writing) | Not sales-specific |
| MT-Bench human judgments | https://huggingface.co/datasets/lmsys/mt_bench_human_judgments | Pairwise human preferences | CC BY 4.0 **[K]** | Judge-agreement sanity check | General chat |
| UltraFeedback | https://huggingface.co/datasets/openbmb/UltraFeedback | GPT-4-rated responses | MIT **[K]** | Optional | LLM-labelled, not human |

**Recommendation:** no good open sales-email corpus exists. Write a **rubric** covering: references the specific commitment and date; correct name/company; correct buyer/supplier framing; ≤120 words; one clear CTA; no invented prices or facts; Hinglish/English register matches the note. Have 2 team members score ~30 drafts, then check LLM-judge agreement (Cohen's κ) on those 30. That *is* the calibration set. Optionally run HelpSteer2 first to confirm the judge's scale behaves.

---

## 10. Company classification (buyer / supplier / competitor; industry)

| Source | Link | Contents | Licence | Use | Caveats |
|---|---|---|---|---|---|
| **MCA company master data** (via OGD) | https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data | ~3.6M Indian companies: CIN, name, RoC, state, reg. date, capital, status, **industrial-activity/NIC code** **[S]** | GODL-India **[S]** | **Priors only**: name-token → NIC-division mapping ("Polymers" → 22, "Textiles" → 13) and realistic name patterns. Optional lookup to enrich a real card | Real companies. For **test people** use fictional company names. Per-RoC CSVs, so pick 2–3 states (GJ, MH, TN). The CIN embeds a NIC code, so labels come for free |
| **NIC-2008 code list** (MoSPI) | https://www.mospi.gov.in (National Industrial Classification 2008 PDF/Excel) | Hierarchical Indian industry codes (section→division→group→class) | Govt publication | **Label space** for industry tagging. Map exhibitor categories → NIC divisions | NIC-2025 revision may exist. Check MoSPI. Either works for a hackathon |
| **GLEIF LEI Golden Copy** | https://www.gleif.org/en/lei-data/gleif-golden-copy | Legal entities incl. ~50k+ Indian entities, names, addresses, legal form | **CC0** **[K]** | Clean Indian company-name corpus for synthetic name realism | No industry field |
| **Wikidata** (SPARQL: companies with `P17=India`, `P452 industry`) | https://query.wikidata.org | Company → industry (free-text QIDs) | **CC0** | Small labelled set of company descriptions → industry | Biased to large firms |
| OpenCorporates | https://opencorporates.com | Global registry aggregation incl. India (from MCA) | **ODbL share-alike**. API key needed. Commercial use paid **[K]** | **Skip**: MCA via OGD is the same source without share-alike | Rate limits |
| US Census NAICS / SIC concordances | https://www.census.gov/naics/ | Code lists + concordances | Public domain | Only if mapping NIC↔NAICS for frontier-model prompts | — |
| Commercial (Lightcast, siccode.com, LSEG) | — | Company → NAICS/SIC | Paid | No | — |

**Recommendation:** buyer/supplier/competitor is **relative to the user's own company**, so it is not a public-dataset problem. Do it with an LLM given (a) your company profile, (b) the card's company name + designation + note, and (c) a NIC-division guess. Evaluate on ~60 hand-labelled fictional scenarios. Use MCA/NIC only to build a name-token → industry lookup and realistic fake names.

---

## Lead scoring
No public dataset matches (CRM lead data is proprietary and personal). Use a transparent rule/LLM hybrid (commitment present, date proximity, buyer intent, decision-maker designation, company size proxy from "Pvt Ltd/Ltd/LLP"). Evaluate on the same fictional scenarios with human-ranked orderings (Kendall τ).

---

## Recommended shortlist for a 1.5-day build (download in this order)

| # | What | Why | Approx size |
|---|---|---|---|
| 1 | `pip install faker augraphy "albumentations<=2.0.8" playwright recordlinkage splink dateparser` + `brew install libraqm` | Generator, degradation, dedup eval (Febrl ships inside recordlinkage/splink) | ~300 MB incl. Chromium |
| 2 | **Noto Sans/Serif Devanagari, Tamil, Gujarati + Noto Sans** + 3–4 Google Fonts display families (Hind, Mukta, Baloo 2, Hind Vadodara, Catamaran) | Correct bilingual card rendering | ~20 MB |
| 3 | **Pincode directory CSV** (OGD or GitHub mirror) + hand-coded GST state codes + top-60 STD codes | Internally consistent fake addresses/phones/GSTINs | ~20 MB |
| 4 | **KIE-HVQA** (full repo) | External abstention benchmark + eval script | **582 MB** |
| 5 | **Sarvam indic-ocr-bench, `small_representative` split only** (ta/gu/hi rows) | Indic reading eval before/after LoRA | ~100–150 MB for that split (est.) |
| 6 | **Naamapadam** ORG/LOC for gu/hi/ta (test or small train shards) + **Aksharantar** gu/hi/ta zips | Native-script org/place text for cards. Name-variant pairs for dedup | ~100–300 MB |
| 7 | **MUCS 2021 Hindi-English test** (443 MB) + **Svarah** (1.1 GB, accept terms) | ASR eval for voice notes | ~1.5 GB |
| 8 | **Hinglish-TOP** repo + **COMI-LINGUA** (NER config) | Hinglish commitment/date and NER exemplars/eval | ~10 MB + ~100 MB |
| 9 | *(optional)* `swami93/indian-names-1.5M` | Extra name variety (recombine first/last) | ~1 MB |
| 10 | *(optional)* one shard of Nemotron-Personas-India | Realistic designations/occupations | ~0.5–1 GB per shard |
| 11 | *(optional, only if time)* CORD-v2 or ReceiptBench | General KIE sanity vs frontier APIs | 2.3 GB / 5.2 GB |

**Core total (items 1–8): ≈ 2.8–3.2 GB**, most of it the ASR eval. Without speech eval, **under 1.3 GB**. Then **generate** ~3–6k synthetic cards (about 30–40% with occlusion/glare and null labels) for the LoRA. On an M4 16 GB, Qwen2.5-VL-3B 4-bit LoRA via mlx-vlm is the realistic choice. 7B 4-bit can fit at small batch and low resolution, but it is slow.

Eval sets you must build yourselves (fictional, ~1–2 h each): 50–100 printed and photographed fictional cards (incl. thumb-over-digits shots), 100 Hinglish notes with gold commitments/dates, a dedup cluster set from your generator, 60 classification scenarios, 30 email drafts scored by humans.

## Do NOT use
- **Non-commercial / share-alike traps:** XFUND (CC BY-NC-SA), FUNSD (NC research), DocILE (token-gated research terms), CoSHE-500 (CC BY-NC), wikineural (CC BY-NC-SA), AI4Bharat IndicSentenceSummarization (CC BY-NC). ImageNet backgrounds bundled with SynthDoG's default config: replace them.
- **Copyleft to keep out of shipped code:** AlbumentationsX (AGPL-3.0; pin the archived MIT albumentations), HeidelTime (GPL-3). CC BY-SA data (MUCS, BSTD images, CMU DoG) is fine for eval, but don't redistribute derivatives without SA.
- **Real personal data:** the Enron corpus / AESLC (real emails), Roboflow and Datacluster visiting-card photos (real people's cards), any B2B lead/contact lists on HF or datahub, naampy/pranaam (electoral-roll derived), NC voter-style ER sets, MCA director data, and Naamapadam PER entities used as whole names. Use MCA only for statistics, never for test contacts.
- **All test people must be fictional:** recombined first/last names, `example.com` emails, generated GSTINs with fake PANs, and never contact a generated phone number (India has no reserved fictional range).
- **Not worth the time in 1.5 days:** IndicVoices (745 GB), Kathbath (174 GB), BSTD detection (17 GB), KVP10k (needs PDF crawling), GLUECoS (Twitter rehydration), TimeBank (LDC licence), OpenCorporates (ODbL + API key).

## Sources consulted (main)
- KIE-HVQA: https://arxiv.org/abs/2506.20168 ; https://huggingface.co/datasets/bytedance-research/KIE-HVQA ; https://neurips.cc/virtual/2025/poster/117155
- ReceiptBench: https://arxiv.org/abs/2605.22413 ; https://aclanthology.org/2026.acl-long.2135/ ; https://github.com/wwwT0ri/ReceiptBench
- Sarvam: https://huggingface.co/datasets/sarvamai/indic-ocr-bench ; https://www.sarvam.ai/blogs/sarvam-vision-2-1
- BSTD: https://arxiv.org/abs/2511.23071 ; https://github.com/Bhashini-IITJ/BharatSceneTextDataset
- IndicSTR12: https://arxiv.org/abs/2403.08007 ; https://ilocr.iiit.ac.in/dataset/34
- OCR abstention: https://arxiv.org/abs/2511.19806 ; https://arxiv.org/abs/2603.19790
- XFUND: https://github.com/doc-analysis/XFUND ; DocILE: https://github.com/rossumai/docile ; KVP10k: https://huggingface.co/datasets/ibm/KVP10k ; CORD: https://huggingface.co/datasets/naver-clova-ix/cord-v2
- Speech: https://www.openslr.org/104 ; https://huggingface.co/datasets/ai4bharat/IndicVoices ; https://huggingface.co/datasets/ai4bharat/Svarah ; https://huggingface.co/datasets/ai4bharat/kathbath ; https://github.com/AI4Bharat/vistaar
- Hinglish NLP: https://arxiv.org/abs/2503.21670 ; https://huggingface.co/datasets/LingoIITGN/COMI-LINGUA ; https://github.com/google-research-datasets/Hinglish-TOP-Dataset
- Temporal: https://arxiv.org/abs/2303.18103 ; https://aclanthology.org/2020.isa-1.2/
- Albumentations licensing: https://albumentations.ai/docs/license/ ; https://albumentations.ai/blog/2025/01-albumentationsx-dual-licensing/
- Pincode/MCA: https://data.gov.in/catalog/all-india-pincode-directory-through-webservice ; https://www.data.gov.in/resource/registrars-companies-roc-wise-company-master-data
- WDC Products: https://arxiv.org/abs/2301.09521
- Names/personas: https://huggingface.co/datasets/nvidia/Nemotron-Personas-India ; https://huggingface.co/datasets/swami93/indian-names-1.5M ; https://appeler.github.io/naampy/about.html
- Faker en_IN provider source (checked on GitHub raw): https://github.com/joke2k/faker/tree/master/faker/providers
