# Held-out test: hackathon voter FAQ

`voter_info_faq_multilingual.csv` is copied unchanged from the #AI4Elections Hackathon public repository
(Rise Networks AI Labs, `data/synthetic/voter_info_faq_multilingual.csv`, licensed CC BY 4.0).
It holds 20 voter questions in English, Pidgin, Hausa, Yorùbá and Igbo.

AIVD was **not tuned on these questions**: language vocabulary was built from our own development
questions (`tests/questions.json`), and this file is used only to measure. `faq_gold.json` lists, for each
question, which sources correctly answer it (written from the Act and Regulations before grading).

Run: `node tests/eval_heldout.js` (prints the tables; `--json out.json` writes per-question results).
