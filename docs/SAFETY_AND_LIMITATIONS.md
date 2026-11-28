# Safety, Privacy and Limitations Statement: AI Voter Desk

## 1. Compliance with hackathon rules
- [x] **No live/institutional system accessed or tested.** AIVD only reads public PDFs that INEC publishes on
  inecnigeria.org (downloaded once and processed offline). It never connects to INEC systems, IReV, BVAS or any
  voter register.
- [x] **Only synthetic, public or authorised data.** Official public documents (Electoral Act 2026, INEC
  guidance) and the hackathon's synthetic FAQ (CC BY 4.0). No personal data is used to build the system.
- [x] **Nonpartisan; no persuasion or microtargeting.** Requests for voting advice and predictions are refused in
  every supported language; no user profiling.
- [x] **Human oversight for consequential decisions.** AIVD informs only; it does not decide eligibility, declare
  results or sanction anyone. Answers can be flagged and are triaged by human reviewers.

## 2. Risk register
| Risk | Who could be harmed | Likelihood | Impact | Mitigation | Residual |
|---|---|---|---|---|---|
| Wrong or unsupported answer (cited provision doesn't fit) | Voter acting on it | Medium (4% on held-out test) | Medium | Verbatim quote + citation always shown; "not legal advice"; 👎/flag → Review Desk; abstention thresholds | Low-medium |
| False "Not covered" (missed answer) | Hausa, Yorùbá, Igbo speakers especially | High in those languages (60-75% of held-out) | Low-medium (no wrong info, but no help) | Points to INEC; vocabulary work with native speakers; tracked on Review Desk | Medium |
| Bias against languages/dialects | Non-English speakers | High today | Medium | Per-language evaluation and notices; translation review sheet; Tiv shown as pending, not faked | Medium |
| Outdated rules | Voter | Low-medium | High | Dated documents labelled and never used alone; Act is controlling; corpus has PDF hashes and dates | Low |
| Conflict between Act and INEC Regulations | Voter, poll officials | Known (s. 47(3)) | Medium | Conflict panel shows both texts; Act controlling; analysis marked "not legally reviewed" | Low-medium |
| Privacy breach / re-identification | Voters | Low | Medium | No accounts, names, IPs or cookies stored; insert-only public access (row-level security tested); voice deleted after transcription; voters asked not to type personal details | Low |
| Secret-key exposure | All data | Happened once in setup, fixed | High | Build refuses secret keys; server-only key for team management; key rotated | Low |
| Misuse by bad actors (e.g. to plan offences) | Public, election integrity | Low-medium | Medium | Manipulation requests refused in 5 languages; the system can only quote the law, never give instructions | Low |
| Adversarial manipulation (spam flags, abuse of logging) | Review team | Medium | Low | Database limits on field lengths and values; rate limit on voice service; reviewers triage | Low-medium |
| Impersonation (AIVD mistaken for INEC) | Voters | Medium | Medium | Terms and footer state AIVD is independent and not INEC; links to INEC sources | Low |
| Over-reliance by users | Voters | Medium | Medium | Caveats on every answer; INEC named as the authority; "Not covered" when unsure | Medium |

## 3. Privacy and data protection
- **Personal data collected:** none intentionally. The question log stores the question text, detected language,
  answer type, citations and time, linked only to a random ID; ratings and flags likewise. Text a voter types could
  contain personal details, so the page asks them not to.
- **Lawful basis:** legitimate interest in improving a civic information service (NDPA 2023); described in the
  privacy notice.
- **Minimisation:** no accounts for voters; no IP addresses, cookies or analytics stored by AIVD; reviewers sign in
  with email only.
- **Voice:** up to 30 s, transcribed by AIVD's own speech service and deleted at once (iPhone recordings exist
  briefly in a temporary file during decoding); never stored or logged.
- **Retention:** logs kept only for the pilot and deleted when it ends (to be confirmed by the team).
- **Access control:** the public key can only insert; reviewers read via row-level security tied to the reviewer
  list; only super admins manage reviewers, through a server function holding the secret key.

## 4. Known limitations
- Coverage in Hausa, Yorùbá and Igbo is limited (25-40% useful on the held-out set); Tiv has no translation yet.
- Translations of the interface and messages are drafts pending native-speaker review.
- Retrieval is lexical: paraphrases far from the Act's wording are often "Not covered".
- Most INEC Regulations text is unproofread OCR (labelled in the app); 3 paragraphs used in the conflict panel
  were checked against the scans by AI and await human confirmation.
- The s. 47(3) conflict analysis is the team's reading and has not been legally reviewed.
- Read-aloud quality depends on the voices installed on the phone; Yorùbá/Igbo/Hausa voices are rare, so the
  English version is often read.
- Voice input runs on a free server that sleeps (first use can take 1-2 minutes) and is limited by its licence to
  1,000 active users per 30 days.
- Not tested with real voters, real screen readers, or on a real low-end phone on a Nigerian 2G network.

## 5. Conditions for further testing
- Native-speaker review and sign-off for Pidgin, Yorùbá, Igbo, Hausa (and a Tiv translation).
- Legal review of the conflict analysis and of the "not legal advice" wording; human proofreading of OCR'd text.
- Usability sessions with consenting voters (including blind, low-literacy and older voters); TalkBack/VoiceOver tests.
- Independent security review of the Supabase policies, the Vercel functions and the speech service.
- A commercial licence from Awarri Technologies before exceeding 1,000 voice-input users per month.
- A larger independently written test set (100+ questions per language) before any wider pilot.
- Agreement with INEC or a recognised civil-society partner before presenting AIVD to the public at scale.

## 6. Statement
"This prototype is not approved for operational electoral deployment."

Signed: ________________ (team representative), ____ December 2026
