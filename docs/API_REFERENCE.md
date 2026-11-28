# API Reference: AI Voter Desk services v0.1

AIVD answers questions in the browser, so there is no "ask" API. These are the optional services around it.
Format: JSON, UTF-8. Timestamps: ISO 8601 (UTC).

---

## 1. Speech-to-text service (Hugging Face Space, `asr-space/app.py`)
Base URL: `https://<username>-aivd-asr.hf.space` (local: `http://localhost:7860`). Auth: none; CORS limited to
`ALLOWED_ORIGINS`. Rate limit: 10 recordings per minute per IP (`RATE_LIMIT_PER_MIN`).

### `POST /transcribe?lang=yo|ha|ig|en`
Purpose: turn a short voice recording into text with the N-ATLaS ASR model for that language.

Request: `multipart/form-data` with one file field `audio` (webm/opus, mp4/aac, ogg or wav; ≤ 3 MB; first 30 s used).

Response `200`
```json
{"text": "Shekara nawa ake bukata kafin a yi zabe", "lang": "ha", "model": "NCAIR1/Hausa-ASR", "seconds": 3.4, "took": 2.1}
```
| Field | Type | Description |
|---|---|---|
| text | string | Transcript, for the voter to check before asking |
| lang | string | Model language used |
| model | string | Hugging Face model id |
| seconds | number | Audio length processed (max 30) |
| took | number | Processing time in seconds |

Errors (`{"detail": "message"}`): 400 unsupported language, empty, unreadable or too-short recording · 413 over
3 MB · 429 rate limited · 500 server error.

### `GET /health`
`{"ok": true, "models": {...}, "loaded": ["ha"], "credit": "Awarri Technologies and the Federal Government of Nigeria, developers of N-ATLaS"}`

Privacy: audio is processed and deleted immediately; neither audio nor text is stored or logged.

---

## 2. Team management (Vercel function, `api/team.js`)
Base URL: the deployed site, e.g. `https://aivd-five.vercel.app`. Auth: `Authorization: Bearer <Supabase access token>`
of a signed-in **super admin**. Responses are `Cache-Control: no-store`.

| Request | Body | Result |
|---|---|---|
| `GET /api/team` | none | `{"me": {...}, "members": [{"user_id","email","role","added_at","invited_by"}]}` |
| `POST /api/team` | `{"action": "invite", "email": "a@b.org", "role": "reviewer"}` | invites by email (or adds an existing account) |
| `POST /api/team` | `{"action": "role", "user_id": "<uuid>", "role": "super_admin"}` | changes a role |
| `POST /api/team` | `{"action": "remove", "user_id": "<uuid>"}` | removes Review Desk access |

Errors (`{"error": "message", "code"?: "not_configured"}`): 400 invalid input / would leave no super admin / removing
yourself · 401 not signed in or expired · 403 not a super admin · 404 not on the team · 405 method · 502 Supabase
invite failed · 503 `SUPABASE_SECRET_KEY` not set.

---

## 3. Database tables (Supabase REST, row-level security)
Public (publishable key): **insert only**. Reviewers (signed in and on `reviewers`): **read**; flags: update
`status`, `resolution`, `reviewer`, `reviewed_at` only.

| Table | Written by | Key fields |
|---|---|---|
| `questions` | voter app | `id` (random uuid), `question` (≤600 chars), `lang`, `type`, `basis`, `reason`, `citations`, `corpus` |
| `feedback` | voter app | `question_id`, `rating` (−1 or 1), `question`, `lang`, `type` |
| `flags` | voter app; reviewers triage | `id`, `category`, `note`, `question`, `answer`, `citations`, `status`, `resolution`, `reviewer`, `reviewed_at` |
| `reviewers` | super admins via `/api/team` or SQL | `user_id`, `email`, `role` (`reviewer` / `super_admin`) |

Allowed `lang` values: `en, pcm, yo, ig, ha, tiv`. Policies and tests: `supabase/*.sql`, `supabase/tests/run.sh`.

Privacy notes: no accounts, IP addresses or cookies stored by AIVD; deletion on request where a voter can identify
their question (see the privacy notice).

## Changelog
| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-11-28 | First documented version: speech service, team function, database tables |
