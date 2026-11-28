# Methodology

## Approach: pure retrieval over an approved corpus (no generative AI in the answer path)
The Track 3 brief allows "retrieval-augmented generation restricted to an approved corpus (or pure
retrieval)". AIVD uses **pure retrieval with extractive answers**: every sentence a voter sees is either a fixed,
reviewed template ("The most relevant provision is s. 47(3)…", refusal messages) or **verbatim text from an
official document**, with its citation. Nothing is generated, so nothing can be invented. This is the main design
choice behind the "zero unsupported answers" target.

## Data (all public, official)
| Source | Form | How it was processed |
|---|---|---|
| Electoral Act 2026 (INEC, 124 pp.) | PDF with text layer | `scripts/ingest_act.py`: drops the right-hand margin-note column by position, splits into 156 sections / 457 subsection records, titles from the Act's own Arrangement of Sections, keeps page numbers, SHA-256 of the PDF |
| INEC Regulations and Guidelines 2026 (41 pp.) | scanned PDF | `scripts/ingest_guidelines.py`: Tesseract OCR with word positions, margin notes used as titles, a second digits-only OCR pass to recover paragraph numbers; 117 paragraphs, long ones split into lettered sub-items |
| 4 older INEC documents (2022-2023) | text and scanned PDFs | same pipeline; marked **dated** and never used as the only basis of an answer |

Details: [DATASHEET.md](DATASHEET.md).

## Answering a question (`ai4elections-prototype/engine.js`)
1. **Language detection** from weighted marker words (accents folded, so "dìbò" and "dibo" both match);
   the user can override it.
2. **Guardrails first:** pattern rules (in all five languages) refuse voting advice, predictions and
   manipulation, with "allow" patterns so informational questions about offences are answered.
3. **Retrieval:** BM25 over the Act, and separately over INEC guidance, after a small multilingual synonym
   lexicon maps Pidgin, Yorùbá, Igbo and Hausa words to the Act's English vocabulary (e.g. *idibo* →
   election/vote, *rumfar* → polling unit, *nzuzo* → secrecy).
4. **Abstention:** a provision is used only if it matches at least 60% of the question's meaningful words; a
   word that appears nowhere in the corpus counts double (it usually means the topic isn't covered). INEC
   guidance alone may answer only when it matches 3+ meaningful words and is a current (2026) document.
   Otherwise the answer is **"Not covered"**, with any weak matches shown as related reading.
5. **Answer:** template lead + verbatim excerpt + citation (section, page, PDF link); supporting INEC guidance;
   the rule-conflict panel when a cited provision has a known conflict.

## Human oversight
Voters can rate (👍/👎) and flag any answer. Flags, ratings and an anonymous question log go to a
Supabase database that the public can only write to; invited reviewers triage them on the Review Desk
(`/admin`), where super admins manage the team. The most-asked "Not covered" questions show what to add next.

## Evaluation method
- **Development test set** (85 questions, `tests/questions.json`): used while building, so it shows the system
  behaves as designed, not how it generalises.
- **Held-out test set** (100 questions): the hackathon's own `voter_info_faq_multilingual.csv`, 20 questions in
  5 languages, **never used for tuning**. For each question we wrote down the acceptable sources *before*
  grading, then graded every answer as correct / partial / safe miss / unsupported / wrongly refused.
- **Accessibility:** axe-core WCAG 2.2 AA scan plus scripted checks for target size, reflow, keyboard use.
- **Low bandwidth:** emulated 2G/3G with a 4x slower CPU; offline behaviour.

Results: [EVALUATION.md](EVALUATION.md).
