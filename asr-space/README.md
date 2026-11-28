---
title: AIVD Speech to Text
emoji: 🎤
colorFrom: green
colorTo: blue
sdk: docker
app_port: 7860
pinned: false
short_description: N-ATLaS speech-to-text for AI Voter Desk
---

# AIVD speech-to-text (N-ATLaS)

Speech-to-text for the AI Voter Desk prototype, using the N-ATLaS ASR models for
Yorùbá, Hausa, Igbo and Nigerian-accented English.

**Credit:** Awarri Technologies and the Federal Government of Nigeria, developers of N-ATLaS
(Yoruba-ASR, Hausa-ASR, Igbo-ASR, NigerianAccentedEnglish). Used under the N-ATLaS terms of use
for civic technology; limited to 1,000 active users per 30 days without a commercial licence.

- `POST /transcribe?lang=yo|ha|ig|en` with a multipart `audio` file (max 30 seconds)
- `GET /health`

Recordings are processed and deleted straight away; neither audio nor text is stored or logged. Setup steps: see the AIVD repository README
("Voice input").
