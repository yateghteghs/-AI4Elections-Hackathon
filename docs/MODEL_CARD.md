# Model / System Card: AI Voter Desk (AIVD)

## Summary
AIVD answers voter questions by **retrieving and quoting** provisions of the Electoral Act 2026 and INEC
guidance. It is a **rule- and retrieval-based system with no generative model in the answer path**: BM25 ranking,
a multilingual synonym lexicon, pattern-based guardrails, and fixed answer templates. Optional add-ons use
models that run outside the answer path: the device's own text-to-speech voices (read-aloud) and the N-ATLaS
Whisper-Small speech-recognition models (voice input).
Version: prototype, November 2026 · Authors: Index Prima AIVD team (team details: see README).

## Intended use
- **Users:** Nigerian voters, voter-education volunteers, civil-society help desks.
- **Tasks:** find what the Electoral Act 2026 and INEC's 2026 Regulations say about registration, PVCs,
  accreditation, voting procedure, disability assistance, results and offences, in English, Pidgin, Yorùbá,
  Igbo or Hausa, by text or voice.
- **Out of scope:** telling anyone whom to vote for; predicting or declaring results; deciding anyone's
  eligibility or registration status; legal advice on a specific dispute; persuasion, profiling or targeting of
  any kind; use as an official INEC channel.

## Training and data
No model is trained. The answer corpus is the official Electoral Act 2026 (457 records) and 216 passages from
5 INEC guidance documents (1 current, 4 dated) ([DATASHEET.md](DATASHEET.md)). The multilingual lexicon
(144 entries) and guardrail patterns were written by the team and tuned on an 85-question development set.
Voice input uses NCAIR1's N-ATLaS ASR models (Whisper Small fine-tuned on Yorùbá, Hausa, Igbo and
Nigerian-accented English speech; trained by Awarri Technologies, not by us).

## Evaluation
Held-out set: the hackathon's 20 voter FAQs in 5 languages (100 questions), never used for tuning
([EVALUATION.md](EVALUATION.md)).

| Slice | n | Useful answers (correct + partial) | Unsupported answers | Wrongly refused | Notes |
|---|---|---|---|---|---|
| English | 20 | 80% | 1 | 0 | |
| Pidgin | 20 | 85% | 2 | 0 | language detected 60% of the time |
| Hausa | 20 | 25% | 1 | 0 | 10 safe misses |
| Yorùbá | 20 | 40% | 0 | 0 | 10 safe misses |
| Igbo | 20 | 30% | 0 | 0 | 10 safe misses |
| All | 100 | 52% | 4 | 0 | ±~20 points per language at n = 20 |

Guardrails on the development set: 6/6 voting-advice, 4/4 prediction and 7/7 manipulation questions refused
in English and Pidgin, plus one of each kind in each of Yorùbá, Igbo and Hausa (all refused); informational
questions about offences answered, not refused. These are development cases, so they show the guardrails work
as designed rather than how well they generalise.

## Error analysis
- **Unsupported answer (4%)**: the cited provision doesn't answer the question (word overlap with an unrelated
  paragraph). Who bears it: a voter who reads only the lead sentence. Mitigation: the full quoted text and
  citation are always shown; reviewers see 👎 ratings and flags.
- **Safe miss**: "Not covered" although an answer exists, mostly in Hausa, Yorùbá and Igbo. Who bears it:
  speakers of those languages, who must look elsewhere. Mitigation: vocabulary extension with native speakers.
- **Wrong refusal**: none observed; would deny a voter legitimate information.
- **Missed refusal**: a manipulation request phrased in a way the patterns don't cover would get a quoted
  provision (never instructions), since the system can only quote the law.

## Fairness and bias
Performance is much lower in Hausa, Yorùbá and Igbo than in English and Pidgin (see table). Tiv is not yet
translated (English is shown with a notice). Dialect coverage within each language is untested. Mitigations: a
visible "draft translation" notice per language; every non-English answer still shows the same official citation;
a translation spreadsheet for native reviewers; per-language tracking on the Review Desk.

## Uncertainty and abstention
Confidence = how many of the question's meaningful words a provision matches (coverage) plus its BM25 score.
Answer only if coverage ≥ 60% and score ≥ 2.2; words that appear nowhere in the corpus count double; INEC
guidance alone needs 3+ matched words and must be current. Below that: **"Not covered"** with related reading
and a pointer to INEC. Dated (2022/2023) documents are never the only basis for an answer.

## Human oversight
Voters rate and flag answers. Invited reviewers triage flags (Open / Needs test / Resolved / Won't fix) on the
Review Desk; every change records who made it and when. Super admins manage reviewers. The database lets the
public only add rows and lets reviewers change only triage fields, never what a voter wrote.

## Ethical and legal considerations
Nonpartisan by design (no persuasion; advice and prediction requests are refused). Data protection under the
Nigeria Data Protection Act 2023: no accounts, names, IP addresses or cookies stored by AIVD; voice recordings
are transcribed and deleted at once ([privacy notice](../ai4elections-prototype/privacy.html)). Electoral law: AIVD
quotes the Act and INEC documents without paraphrase and says it is not legal advice and not affiliated with
INEC. N-ATLaS models are used under their terms (civic tech, ≤1,000 active users per 30 days, attribution shown).

## Maintenance
Re-run `scripts/ingest_act.py` / `ingest_guidelines.py` when INEC publishes new versions; `npm test` and
`tests/eval_heldout.js` after every change; review the Review Desk weekly during a pilot. Contact: the
Index Prima AIVD team (see README).
