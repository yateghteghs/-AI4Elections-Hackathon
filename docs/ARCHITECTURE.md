# Architecture and Technical Design: AI Voter Desk

## 1. Overview
A static web app (installable, offline-capable) that answers voter questions **in the browser** from the official
corpus, plus three optional cloud services: a database for flags/ratings/logs (Supabase), a team-management
function (Vercel), and a speech-to-text service (Hugging Face Space running N-ATLaS).

```mermaid
flowchart LR
  V[Voter's phone<br/>index.html + engine.js<br/>Act + INEC guidance + languages] -->|answers computed locally| V
  V -. "voice (optional)" .-> ASR[Speech service<br/>HF Space · N-ATLaS ASR]
  V -. "insert-only: questions, 👍/👎, flags" .-> DB[(Supabase<br/>row-level security)]
  R[Reviewer<br/>admin.html] -->|email sign-in| DB
  R -->|super admins| T[/api/team<br/>Vercel function/] -->|secret key, server-side| DB
  SW[Service worker] --- V
  P[INEC PDFs] -->|ingest scripts, offline| V
```

## 2. Components
| Component | Responsibility | Tech | Location |
|---|---|---|---|
| Voter app | Question box, answers, citations, conflict panel, languages, read-aloud, voice button, flags | HTML/CSS/vanilla JS, no framework | `ai4elections-prototype/index.html` |
| Answer engine | Language detection, guardrails, BM25 retrieval, abstention, answer composition | Vanilla JS (runs in browser and Node) | `engine.js` |
| Corpus | Act (457 records), INEC guidance (216 passages), rules, languages | Generated JS data files | `data/` |
| Ingest pipeline | PDF → corpus (margin-column removal, OCR, paragraph splitting) | Python, poppler, pdfplumber, Tesseract | `scripts/ingest_act.py`, `scripts/ingest_guidelines.py` |
| Offline support | Cache app + corpus after first visit | Service worker, web app manifest | `sw.js`, `manifest.webmanifest` |
| Review Desk | Usage stats, unanswered questions, 👎 answers, refusals, flag triage, team panel | HTML/JS, Supabase REST + Auth over `fetch` | `admin.html` |
| Database | Flags, question log, feedback, reviewers; row-level security | Supabase (PostgreSQL) | `supabase/*.sql` |
| Team function | Invite/remove reviewers, change roles (super admins only) | Vercel serverless (Node) | `../api/team.js` |
| Speech service | Speech → text with N-ATLaS ASR (yo, ha, ig, Nigerian English) | FastAPI, transformers, ffmpeg on a free HF Space | `../asr-space/` |
| Build | Copies site files, writes `config.js` from env vars, refuses secret keys | Node script | `scripts/build_web.js`, `../vercel.json` |

## 3. Data flow
1. A voter types or speaks a question. **Typed questions never leave the phone to be answered**: the engine runs
   locally against the bundled corpus.
2. If sharing is configured, the question text, detected language, answer type and citations are inserted into
   `questions` with a random ID (no account, IP or cookie). 👍/👎 go to `feedback`; flags to `flags`.
3. Voice: the recording (≤30 s) goes to the speech service, is transcribed, and is deleted at once; the text is placed
   in the question box for the voter to check.
4. Reviewers read and triage via row-level security; nothing can be read with the public key.
5. Personal data could appear only if a voter types it; the page asks them not to. Retention: pilot only.

## 4. Models and logic
- **No generative model in the answer path.** BM25 over title + text + curated keywords; synonym lexicon maps
  Pidgin/Yorùbá/Igbo/Hausa words to the Act's vocabulary; accents folded.
- **Guardrails** (regex, per language) run before retrieval: voting advice, prediction, manipulation; "allow"
  patterns let informational questions through.
- **Abstention:** coverage ≥ 60% of meaningful words and score ≥ 2.2; unknown words count double; guidance-only
  answers need 3+ matched words and a current document; else "Not covered" + related reading.
- **Speech:** N-ATLaS Whisper-Small ASR (server); read-aloud uses the device's own voices (Web Speech API).

## 5. Human oversight points
- Every answer can be rated and flagged → Review Desk queue (Open / Needs test / Resolved / Won't fix).
- Most-asked "Not covered" questions and recent 👎 answers guide corpus and vocabulary updates.
- Corpus changes go through the ingest scripts and tests; translations through native-speaker review.
- If no reviewer is available, AIVD keeps working; flags wait in the queue (and on the voter's device).

## 6. Security and privacy design
Authentication: none for voters; reviewers use Supabase email sign-in links (invite-only, sign-ups disabled).
Access control: PostgreSQL row-level security (`supabase/002_dashboard.sql`, `003_team.sql`, `004_languages.sql`),
tested by `supabase/tests/run.sh`. Secrets: only the publishable key reaches browsers; the secret key lives in a
server-only Vercel variable used by `/api/team`; the build refuses to publish secret keys. Transport: HTTPS everywhere.

| Threat (STRIDE) | Component | Mitigation | Residual risk |
|---|---|---|---|
| Spoofing a reviewer | Review Desk | Email sign-in links; invite-only; reviewer list checked in the database | Low |
| Tampering with voters' flags | Database | Reviewers can update only status/resolution/reviewer columns; no deletes | Low |
| Repudiation of triage actions | Database | `reviewer` and `reviewed_at` stored on every change | Low |
| Information disclosure (logs) | Database | Public key is insert-only; reads need reviewer membership | Low |
| Secret-key leak | Build/config | Build rejects secret keys; secret only in server function env | Low |
| Denial of service (spam inserts, voice abuse) | Database, speech service | Field length/value checks; per-IP rate limit and size cap on voice; free tiers cap cost | Medium |
| Elevation of privilege | Team function | Caller's token verified with Supabase; must be super admin; last super admin protected | Low |
| Prompt injection / jailbreak | Answer engine | Not applicable: no generative model; only verbatim quotes | Very low |

Dependencies: no runtime JS dependencies in the voter app; Python service pins versions in `requirements.txt`.

## 7. Deployment and operations
- **Voter app + Review Desk + team function:** Vercel (free tier), deployed from GitHub on every push; `vercel.json`
  builds `dist/` with `scripts/build_web.js`.
- **Database:** Supabase (free tier); run `supabase/schema.sql` then `002`-`004`.
- **Speech service:** Hugging Face Space (free CPU tier); see the README "Voice input" steps.
- **Local:** `cd ai4elections-prototype && python3 -m http.server 8080` (no build needed); tests via `npm test`.
- **Resources:** voter app 283 KB compressed; answers in under 0.4 s on a slow phone; works offline after first visit.
- **Monitoring:** the Review Desk (usage, unanswered questions, flags); build stamp shown in the Review Desk footer.

## 8. Scalability and sustainability
- **Cost drivers:** almost none for answering (static files, computed on the phone). Supabase free tier covers a pilot;
  the voice service is the only compute-heavy part (free Space sleeps; paid hosting or GPU needed at scale).
- **Scaling limits:** N-ATLaS licence caps voice input at 1,000 active users per 30 days without a commercial licence;
  Supabase free-tier storage; native-speaker review capacity.
- **Maintenance:** re-ingest when INEC publishes new documents; expand vocabulary from Review Desk data.
- **Handover:** open source (MIT code, CC BY 4.0 docs and data); no proprietary dependencies in the answer path.

## 9. Decisions log
| Date | Decision | Alternatives | Reason |
|---|---|---|---|
| 2026-11-18 | Pure retrieval with verbatim quotes, no LLM answers | RAG with an LLM | Zero invented rules; works offline; no per-question cost; auditable |
| 2026-11-18 | Answer in the browser | Server-side API | Offline use, privacy (typed questions never leave the phone), near-zero cost |
| 2026-11-18 | Drop the Act's margin-note column by position | Plain text extraction | Margin headings were mixing into the legal text |
| 2026-11-18 | Act controls; dated INEC documents never answer alone | Treat all sources equally | Avoid giving voters outdated 2022/2023 rules |
| 2026-11-18 | Supabase insert-only public access + reviewer RLS | Custom backend | Free, auditable, testable security rules |
| 2026-11-18 | Yorùbá/Igbo/Hausa interface as drafts; Tiv pending | Machine-translate everything | Wrong text in a voter tool is worse than a clear "pending" notice |
| 2026-11-28 | Device voices for read-aloud; N-ATLaS on a free Space for voice input | Paid cloud speech APIs | Free prototype; Nigerian-language speech recognition |
| 2026-11-28 | Service worker for offline use | Online only | Track 3: low connectivity, 2G |
