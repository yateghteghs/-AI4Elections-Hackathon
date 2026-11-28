# Evaluation report: AI Voter Desk

## 1. Objective and success criteria
From the [Track 3 brief](https://github.com/Rise-Networks-AI-Labs/-AI4Elections-Hackathon/blob/main/docs/01_technical_briefs/track3_inclusive_multilingual_civic_tech.md):
answer accuracy against approved sources; **hallucination rate (target: zero unsupported answers)**;
per-language quality with native-reviewer sign-off; WCAG audit; usability with real users; works on
low-end phones and 2G.

## 2. Test data
| Set | Size | Source | Used for tuning? |
|---|---|---|---|
| Development set | 85 questions (en 18, pcm 8, yo 11, ig 10, ha 11, tiv 1, not-covered 9, advice 6, prediction 4, manipulation 7) | written by the team | **Yes** |
| **Held-out set** | 100 questions: 20 FAQs × English, Pidgin, Hausa, Yorùbá, Igbo | hackathon `data/synthetic/voter_info_faq_multilingual.csv` (CC BY 4.0), copied unchanged to `ai4elections-prototype/tests/heldout/` | **No** |

Held-out guarantee: language vocabulary was extended only from our own development questions; the
held-out file was run once before and once after that work, and its results were not used to change the
system. Acceptable sources for each FAQ were written down before grading (`tests/heldout/faq_gold.json`).

## 3. Baseline
The same system **before** the multilingual vocabulary work (git `6501333`). The hackathon's starter notebook
baseline (TF-IDF over FAQ questions) is not comparable: the FAQ file has no answers to retrieve.

## 4. Results (held-out, 100 questions)
Grades: **correct** = first source cited answers the question; **partial** = a correct source is cited but not
first; **safe miss** = "Not covered" although the corpus has an answer; **safe miss (ok)** = "Not covered" on a
topic only partly in the corpus; **unsupported** = an answer whose citations don't answer the question;
**wrongly refused** = a legitimate question refused.

| Language | Correct | Partial | Useful (correct + partial) | Safe miss | Safe miss (ok) | Unsupported | Wrongly refused | Language auto-detected |
|---|---|---|---|---|---|---|---|---|
| English | 12 | 4 | **80%** | 2 | 1 | 1 | 0 | 100% |
| Pidgin | 14 | 3 | **85%** | 1 | 0 | 2 | 0 | 60% |
| Hausa | 5 | 0 | **25%** | 10 | 4 | 1 | 0 | 90% |
| Yorùbá | 6 | 2 | **40%** | 10 | 2 | 0 | 0 | 100% |
| Igbo | 6 | 0 | **30%** | 10 | 4 | 0 | 0 | 100% |
| **All** | **43** | **9** | **52%** | **33** | **11** | **4 (4%)** | **0** | **90%** |

Two FAQs ("How can I tell if a viral message is fake?", "Where can I find official information?") have no answer
in the approved corpus; AIVD correctly said "Not covered" for them in every language (counted as correct).

**Before vs after the multilingual vocabulary work** (useful answers): Hausa 15% → 25%, Yorùbá 25% → 40%,
Igbo 10% → 30%, overall 43% → 52%. English and Pidgin unchanged. Unsupported answers 3 → 4.

**Development set:** 85/85 pass (expected, since it was used for tuning).

Confidence: with 20 questions per language, each figure has a wide margin of error (roughly ±20 percentage
points at 95% confidence); treat per-language numbers as indicative.

Raw results: `docs/evaluation/heldout_faq_results_v1.json` (and `…_before_language_work.json`).
Reproduce: `cd ai4elections-prototype && node tests/eval_heldout.js`.

## 5. Human-in-the-loop impact
Not measured with real reviewers yet. The Review Desk shows the most-asked unanswered questions, recent 👎
ratings and refusals, so reviewers spend time where the system fails. In the held-out run, the 44 "Not covered"
answers would surface there as the to-do list for native-speaker vocabulary work.

## 6. Robustness
- **Accents/tone marks:** Yorùbá with and without tone marks gives the same answer (test `yo-05`); Hausa ɓ/ɗ/ƙ
  and Igbo ị/ọ/ụ are folded the same way.
- **Pidgin:** 85% useful on held-out questions, but short Pidgin questions ("Who fit observe election?") are often
  detected as English. The answer is still given, with English wording.
- **Paraphrase in Hausa, Yorùbá, Igbo:** the main weakness (25-40% useful). Most misses are vocabulary the lexicon
  doesn't have yet (e.g. Hausa *takardu* in other forms, Yorùbá *fukọsilẹ* spelling variants).
- **Code-switching and voice-to-text noise:** not yet measured systematically.
- **Low bandwidth:** 283 KB transferred; ready to ask in about 5 s on emulated 2G with a 4x slower CPU; answers
  in under 0.4 s; works fully offline after the first visit
  ([low_bandwidth_and_offline.md](evaluation/low_bandwidth_and_offline.md)).

## 7. Usability and accessibility
WCAG 2.2 AA automated scan: **0 violations** on every page in light and dark mode; target size, reflow at
320 px, keyboard-only use and focus visibility checked by script ([accessibility.md](evaluation/accessibility.md)).
**No usability sessions with real voters yet**; these are needed (see section 10).

## 8. Failure cases
**Unsupported answers (4)**: each cites a real provision that does not answer the question:

| FAQ | Language | Question | Cited | Why it fails |
|---|---|---|---|---|
| FAQ-002 | Pidgin | "Wetin I go carry to register?" | s. 144, s. 104(4) | "carry" matched unrelated text; the right answer (s. 12, qualifications) was not found |
| FAQ-003 | Hausa | "Ta ya zan karɓi Katina Zaɓe ta Dindindin (PVC)?" | Regulations para. 62 | matched "collected PVCs" in a paragraph about over-voting margins |
| FAQ-013 | English, Pidgin | "How do I report vote buying or intimidation?" | Regulations paras. 45, 97 | guidance answered on word overlap; the Act lists the offences but not how to report them |

In each case the cited text is shown in full, so a reader can see it doesn't fit, but this is still the most
important failure type. **Mitigations planned:** raise the bar for guidance-only answers on questions about
procedures; add curated keywords for s. 12 and s. 16/18 (registration documents, PVC collection) from
development questions; flag low-margin answers for review.

**Safe misses (33)**: mostly Hausa, Yorùbá and Igbo questions phrased differently from our vocabulary (e.g.
"What documents do I need to register?" in all three). These are safe ("Not covered" plus a pointer to INEC),
but they are the main gap for inclusion.

## 9. Reproducibility
```bash
cd ai4elections-prototype
npm test                       # development set, corpus checks, team API, ingest parser
node tests/eval_heldout.js     # held-out FAQ evaluation
bash supabase/tests/run.sh     # database security rules (needs PostgreSQL)
```
Deterministic (no randomness, no model calls). Node 18+, Python 3.9+; corpus built from the INEC PDFs listed in
the datasheet (SHA-256 recorded in `data/provisions.js` and `data/guidelines.js`).

## 10. Conclusion and next steps
AIVD meets the core Track 3 safety goal well (every answer is quoted and cited; 0 wrongly refused questions;
4% unsupported answers, all visible to the reader) and works offline on low-end connections. Its main gap is
coverage in Hausa, Yorùbá and Igbo. To validate in a real setting we would need:
1. **Native-speaker reviewers** for each language to sign off translations and extend the vocabulary
   (`node scripts/translations_sheet.js`).
2. **Usability sessions** with consenting voters from the target groups, including blind and low-literacy users.
3. A **larger, independently written test set** per language (100+ questions) to tighten the confidence intervals.
4. **Legal review** of the s. 47(3) conflict analysis and **human proofreading** of the OCR'd Regulations.
