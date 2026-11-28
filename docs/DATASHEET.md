# Datasheets: AI Voter Desk

AIVD uses four datasets: the **Act corpus**, the **INEC guidance corpus**, the **development test set** and the
**held-out test set**. None contains personal data.

---

## A. Electoral Act 2026 corpus (`ai4elections-prototype/data/provisions.js`)
1. **Motivation:** the approved source AIVD answers from. Created by the Index Prima AIVD team for the
   #AI4Elections Hackathon (self-funded).
2. **Composition:** 457 records = the 156 sections of the Electoral Act 2026 split into subsections. Fields: `id`
   (e.g. `s47-3`), `section`, `subsection`, `part`, `title` (from the Act's Arrangement of Sections), `text`
   (verbatim), `page`, `topic` (keyword tag), `keywords` (search aids from `data/keywords.json`), `verified: true`.
   Public, official text. No personal or sensitive data. Schedules are excluded.
3. **Collection:** PDF downloaded from INEC's guidelines page (`https://inecnigeria.org/documents/Electoral-Act-2026.pdf`,
   18 November 2026, 124 pages, SHA-256 `d051d7ab6b7ae14d94ddc7d9484bad583a09e4dbd82d2d08f030494f97c8c086`).
4. **Preprocessing:** `scripts/ingest_act.py`: body text extracted by position (the right-hand margin-note column
   is dropped so headings don't mix into the law), running headers/footers removed, table of contents skipped,
   sections and subsections split, line-break hyphenation repaired. Checks: sections 1-156 with no gaps
   (`tests/test_corpus.js`), parser fixtures (`tests/test_ingest.py`), manual spot checks of s. 12, 22, 47, 54.
5. **Uses:** retrieval and verbatim quotation with citations. **Must not** be paraphrased into new "rules" or
   presented as an INEC service.
6. **Distribution:** the Act is a public law; the derived file is in the repo. Versioned by PDF hash and ingest date.
7. **Maintenance:** re-run the ingest script when the Act is amended; report errors via "Flag for review" or GitHub issues.
8. **Limitations:** English only (the official language of the Act); keyword topic tags are approximate.

---

## B. INEC guidance corpus (`ai4elections-prototype/data/guidelines.js`)
1. **Motivation:** INEC's procedures fill gaps the Act leaves (e.g. phones in the voting cubicle, BVAS failure steps).
2. **Composition:** 216 passages from 5 documents listed at `https://inecnigeria.org/elections/guidelines`
   (`scripts/guidelines_manifest.json`):

   | Document | Year | Status | Text | Passages |
   |---|---|---|---|---|
   | Regulations and Guidelines for the Conduct of Elections, 2026 | 2026 | current | OCR (scanned) | 123 (paras. 1-117) |
   | Procedure for Electronic Transmission & Collation of Results | 2022 | dated | text layer | 14 |
   | 2023 General Election Voting Procedures | 2023 | dated | text layer | 6 |
   | Press release: Conduct of Supplementary Elections | 2023 | dated | OCR | 4 |
   | Revised Framework and Regulations for IDP Voting | 2022 | dated | OCR | 69 |

   Fields: `id`, `docId`, `ref` (e.g. `para. 26`), `title`, `text`, `page`, `ocr`, `verified`, `proofread`, `topic`.
3. **Collection:** PDFs downloaded 18 November 2026; SHA-256 per document recorded in `AIVD_GUIDE_DOCS`.
4. **Preprocessing:** `scripts/ingest_guidelines.py`: text layer where present, otherwise Tesseract 5 OCR at 300 dpi
   with word positions; margin notes used as titles; second digits-only OCR pass for paragraph numbers;
   running footers removed; long paragraphs split into lettered sub-items. Corrections in `data/proofread.json`.
5. **Uses:** supporting citations; answers on their own only when current (2026) and well matched.
   **Dated documents must never be the only basis for an answer.**
6. **Distribution:** public INEC documents; derived file in the repo; source PDFs are not committed (19 MB) but
   re-downloadable by the script.
7. **Maintenance:** proofread OCR passages (set `verified: true` per passage in `data/proofread.json`); re-ingest
   when INEC publishes new versions.
8. **Limitations:** 196 of 216 passages are unproofread OCR (labelled in the app); 3 have had an AI-assisted check
   against the scans. Older documents quote the 2022 Act, so section numbers may differ.

---

## C. Development test set (`ai4elections-prototype/tests/questions.json`)
1. **Motivation:** regression tests while building AIVD.
2. **Composition:** 85 questions written by the team: English 18, Pidgin 8, Yorùbá 11, Igbo 10, Hausa 11, Tiv 1,
   not covered 9, voting advice 6, prediction 4, manipulation 7. Each has an expected outcome (answer / not
   covered / refused), and where relevant the expected section, topic or guidance paragraph.
3. **Collection:** written by the team, Nov 2026; non-English questions drafted with AI assistance, **not yet
   reviewed by native speakers**.
4. **Preprocessing:** none.
5. **Uses:** regression testing. **Not** a measure of generalisation (the system was tuned on it).
6. **Distribution:** in the repo, CC BY 4.0.
7. **Maintenance:** add a case for every fixed failure.
8. **Limitations:** small; questions in Hausa, Yorùbá and Igbo may not reflect how native speakers phrase things.

---

## D. Held-out test set (`ai4elections-prototype/tests/heldout/`)
1. **Motivation:** an independent measure of answer quality.
2. **Composition:** the hackathon's `voter_info_faq_multilingual.csv`, 20 FAQs × 5 languages (synthetic,
   written by the organisers), plus `faq_gold.json`: acceptable sources per FAQ, written by the team before grading.
3. **Collection:** copied unchanged from the #AI4Elections Hackathon public repository (Rise Networks AI Labs),
   CC BY 4.0.
4. **Preprocessing:** none.
5. **Uses:** evaluation only, **never for tuning**.
6. **Distribution:** CC BY 4.0, attribution to Rise Networks AI Labs.
7. **Maintenance:** gold sources should be reviewed by an electoral-law mentor.
8. **Limitations:** 20 questions per language; the FAQ answers in the source file are empty, so "correct" means
   "cites a source our team judged to answer the question", not agreement with an official answer key.
