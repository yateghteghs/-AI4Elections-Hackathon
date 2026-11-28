# AI Voter Desk (AIVD)
> Cited answers to voter questions from the Electoral Act 2026 and INEC guidance, in English, Pidgin, Yorùbá, Igbo and Hausa, by text or voice, even offline.
> **Track:** 3 (Inclusive and Multilingual Civic Tech), problem 3A | **Team:** Index Prima (members to be confirmed) | **Status:** Prototype

## Problem
Voters struggle to get trustworthy answers about how voting works. The Electoral Act 2026 is a 124-page legal text in
formal English; INEC's 2026 Regulations are a scanned PDF; rumours and chatbots can invent rules. Speakers of
Nigerian languages, low-literacy and visually impaired voters, and people on 2G or with no connection are hit hardest.
Full statement: [docs/PROBLEM_STATEMENT.md](docs/PROBLEM_STATEMENT.md) ·
[Track 3 brief](https://github.com/Rise-Networks-AI-Labs/-AI4Elections-Hackathon/blob/main/docs/01_technical_briefs/track3_inclusive_multilingual_civic_tech.md), problem **3A**.

## What it does (and does not do)
- **Does:**
  - answer only from the official Electoral Act 2026 and INEC guidance, quoting the text with section, page and PDF link;
  - say **"Not covered"** instead of guessing;
  - show a **rule-conflict panel** where the Act and INEC's Regulations differ (s. 47(3) vs paras. 26, 65, 66);
  - work in five languages (Tiv prepared), with read-aloud (Slow / Normal / Fast) and voice input (N-ATLaS speech recognition);
  - work **offline** after the first visit and on 2G;
  - let voters rate and flag answers for a human **Review Desk**.
- **Does NOT:**
  - tell anyone how to vote or predict results (those requests are refused in every language);
  - help with manipulation;
  - declare results, check anyone's registration or decide eligibility;
  - give legal advice;
  - store names, accounts, IP addresses, cookies or voice recordings;
  - claim to be INEC.

## Demo
- **Live:** https://aivd-five.vercel.app (Review Desk with sample data: https://aivd-five.vercel.app/admin?demo)
- **Video (3 min):** _link to be added_; script in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)
- Try:
  - "What happens if the BVAS fails at my polling unit and is not replaced?"
  - "Wetin go happen if BVAS machine spoil?"
  - "Ta ni kí n dìbò fún?"
  - "Shekara nawa ake bukata kafin a yi zaɓe?"

## Quick start
```bash
git clone https://github.com/yateghteghs/-ai4elections-hackathon.git && cd -- -ai4elections-hackathon/ai4elections-prototype
python3 -m http.server 8080          # then open http://localhost:8080 (no build or install needed)
npm test                             # 85 development questions + corpus, team-API and ingest checks
node tests/eval_heldout.js           # held-out evaluation on the hackathon FAQ (100 questions)
```
Expected result: the app loads with a green "Official text loaded…" banner; tests print `TOTAL 85/85`.
Tested on: Ubuntu 24.04, Node 22, Python 3.13, Chromium (Playwright). Deploying to Vercel, Supabase and the voice
service: see [ai4elections-prototype/README.md](ai4elections-prototype/README.md).

## Data
All public, official or synthetic; **no personal or live-system data**:
- the Electoral Act 2026 and five INEC guidance documents (downloaded from inecnigeria.org, processed offline);
- the hackathon's synthetic multilingual FAQ (CC BY 4.0), used only as a held-out test.

See [docs/DATASHEET.md](docs/DATASHEET.md).

## How it works
- **Pure retrieval, no generative model in the answer path.** BM25 search over the Act and guidance.
- **Multilingual synonym lexicon** that maps Pidgin, Yorùbá, Igbo and Hausa words to the Act's vocabulary.
- **Guardrails** run before any search.
- **Abstention rules** decide when to say "Not covered".
- **Answers are verbatim quotes** with citations, so nothing can be invented.

Details: [docs/METHODOLOGY.md](docs/METHODOLOGY.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/MODEL_CARD.md](docs/MODEL_CARD.md), [docs/API_REFERENCE.md](docs/API_REFERENCE.md).

## Results
| Metric | Value | Test set | Notes |
|---|---|---|---|
| Useful answers (correct + partial) | **52%** (en 80%, pcm 85%, yo 40%, ig 30%, ha 25%) | Held-out: hackathon FAQ, 20 × 5 languages | Never used for tuning |
| Unsupported answers | **4 / 100** | same | Cited provision doesn't answer the question; text is always shown |
| Wrongly refused | **0 / 100** | same | |
| Correct "Not covered" on topics outside the corpus | **10 / 10** | same | |
| Development tests | **85 / 85** | Our own questions (used for tuning) | Shows designed behaviour, not generalisation |
| WCAG 2.2 AA automated scan | **0 violations** | 6 pages × light/dark | Plus target size, reflow, keyboard checks |
| Load on emulated 2G, 4x slower CPU | **~5 s**, 283 KB | Local test | Answers in < 0.4 s; works offline |

Full report with failure cases: [docs/EVALUATION.md](docs/EVALUATION.md).

## Safety, privacy and limitations
See [docs/SAFETY_AND_LIMITATIONS.md](docs/SAFETY_AND_LIMITATIONS.md). Human oversight:
- voters flag answers;
- reviewers triage them on the Review Desk;
- super admins manage the team;
- the public can only insert data (database security rules are tested).

Main limits:
- weaker coverage in Hausa, Yorùbá and Igbo;
- translations awaiting native-speaker review;
- OCR'd Regulations mostly unproofread;
- not yet tested with real voters.

**This prototype is not approved for operational electoral deployment.**

## Accessibility and languages
- **Languages:** English, Nigerian Pidgin, Yorùbá, Igbo, Hausa (interface drafts pending native review); Tiv
  selectable with English fallback.
- **Accessibility:** WCAG 2.2 AA automated scan passes ([docs/evaluation/accessibility.md](docs/evaluation/accessibility.md)).
  Read-aloud, voice input, keyboard use, and light/dark themes are supported.
- **Low bandwidth:** 283 KB, installable, works offline after the first visit
  ([docs/evaluation/low_bandwidth_and_offline.md](docs/evaluation/low_bandwidth_and_offline.md)).

## Team and contributions
| Name | Role | GitHub |
|---|---|---|
| _to be confirmed_ | | |

## Repository layout
This repository is a fork of the [#AI4Elections Hackathon template](https://github.com/Rise-Networks-AI-Labs/-AI4Elections-Hackathon).
The organisers' original README is kept as [HACKATHON_README.md](HACKATHON_README.md); their briefs, templates,
starter data and notebooks are unchanged in `docs/01_*`-`docs/05_*`, `data/`, `notebooks/`, `src/` and `tools/`.

| Path | What it is |
|---|---|
| `ai4elections-prototype/` | The AIVD web app, answer engine, corpus, ingest scripts, tests, Supabase SQL |
| `api/` | Vercel serverless function for the Review Desk team panel |
| `asr-space/` | Speech-to-text service (N-ATLaS) for a free Hugging Face Space |
| `docs/*.md`, `docs/evaluation/` | Our submission documents and evaluation results |
| `vercel.json` | Deployment configuration |

## Licence and acknowledgements
- **Code:** MIT ([LICENSE](LICENSE)). **Documentation and data we created:** CC BY 4.0 ([LICENSE-docs](LICENSE-docs)).
- **Electoral Act 2026 and INEC documents:** public documents of the Independent National Electoral Commission,
  quoted verbatim. AIVD is independent and not affiliated with INEC.
- **Held-out FAQ:** #AI4Elections Hackathon, Rise Networks AI Labs (CC BY 4.0).
- **Voice input:** N-ATLaS ASR models by Awarri Technologies and the Federal Government of Nigeria, developers of
  N-ATLaS (Yoruba-ASR, Hausa-ASR, Igbo-ASR, NigerianAccentedEnglish), used under the N-ATLaS terms of use.
- **Tools:** Tesseract OCR, poppler, pdfplumber, Supabase, Vercel, Hugging Face Spaces, axe-core (testing),
  Playwright (testing).

### AI-tool assistance disclosure
This prototype was built with substantial help from an AI coding assistant (Claude, by Anthropic).

**What it helped with:**
- writing most of the code (engine, ingest scripts, web pages, database policies, server functions);
- the tests and documentation;
- the draft Pidgin, Yorùbá, Igbo and Hausa interface text and test questions;
- an AI-assisted check of three OCR'd paragraphs against the scanned pages.

**How we verified it:**
- automated tests (85 development questions, corpus checks, a team-API permission test, database security tests on
  PostgreSQL, ingest parser tests);
- a held-out evaluation the system was never tuned on;
- browser tests (offline, accessibility, voice and read-aloud flows);
- manual spot checks of quoted provisions against the PDFs.

**Not yet verified by people:**
- the translations (native-speaker review pending);
- the OCR'd Regulations text (except as noted);
- the legal analysis in the s. 47(3) conflict panel.
