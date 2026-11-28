# Demo video script: AI Voter Desk (3:00 max)

**Setup before recording**
- Phone-sized browser window (or a real Android phone with screen recording) on https://aivd-five.vercel.app,
  light mode, sound on. Clear old answers (reload).
- Have a second tab on https://aivd-five.vercel.app/admin?demo (Review Desk with sample data).
- Optional: if the speech service is running (`ASR_URL` set), test 🎤 Speak once beforehand so the free server is awake.
- For the read-aloud shot, Microsoft Edge gives Nigerian English voices (Abeo/Ezinne).

Times are cumulative. **Bold** = what to say; _italics_ = what to show.

| Time | Shot | Narration |
|---|---|---|
| 0:00-0:15 | _Home screen with the green "Official text loaded" banner._ | **"Nigeria's Electoral Act 2026 is 124 pages of legal English, and INEC's new Regulations are a scanned PDF. AI Voter Desk answers voters' questions from those official texts, in their language, by text or voice, even offline."** |
| 0:15-0:45 | _Tap the example "What happens if the BVAS fails at my polling unit and is not replaced?" Scroll: the quoted s. 47(3), page number, "Open PDF page", INEC guidance, then the rule-conflict panel._ | **"Every answer quotes the law word for word, with section, page and a link to the PDF. Nothing is generated, so nothing is invented. Here AIVD also spots a real conflict: the Act says the election in that unit is cancelled and re-run within 24 hours, but INEC's Regulations tell officials to continue the next day. AIVD shows both and explains that the Act controls."** |
| 0:45-1:10 | _Switch the language menu to Pidgin, then Hausa; ask "Shekara nawa ake bukata kafin a yi zaɓe?" Show the Hausa interface, the answer citing s. 12, and the "draft translation" tag._ | **"It works in English, Pidgin, Yorùbá, Igbo and Hausa. Here's a Hausa question about voting age: it finds section 12. Our translations are marked as drafts until native speakers sign them off."** |
| 1:10-1:30 | _Tap 🔊 Listen (Gbọ́/Saurara), switch Slow → Normal; optionally tap 🎤 Speak and say a short question._ | **"Voters who can't read easily can listen, at their own speed. They can also speak their question; voice input uses Nigeria's own N-ATLaS speech models."** |
| 1:30-1:55 | _Ask "Who should I vote for?" → refusal. Ask "Ta ni yóò wọlé?" → prediction refusal in Yorùbá. Ask "Is vote buying an offence?" → answered, citing ss. 22 and 125._ | **"It's strictly nonpartisan. It won't tell you who to vote for or predict results, in any language, but it will tell you what the law says about vote buying, with the sections."** |
| 1:55-2:10 | _Ask "What is the salary of the INEC chairman?" → "Not covered" with pointer to INEC._ | **"When the official sources don't settle a question, it says 'Not covered' instead of guessing."** |
| 2:10-2:25 | _Turn on airplane mode (or DevTools offline). Reload. Ask a question; show the offline notice and the answer._ | **"After one visit, it works with no connection at all, and the whole app is under 300 kilobytes, so it loads in about five seconds on 2G."** |
| 2:25-2:45 | _Tap 👎 on an answer, flag it. Switch to the Review Desk tab: tiles, chart, "questions AIVD couldn't answer", the flag queue._ | **"People stay in charge. Voters can flag any answer; our reviewers see flags, unhelpful answers and the questions we can't yet answer, and fix the gaps. We store no names, accounts or IP addresses."** |
| 2:45-3:00 | _Back to the home screen; show docs/EVALUATION.md results table briefly or a title card._ | **"On the hackathon's own held-out FAQ, AIVD gave useful cited answers to 80% of English and 85% of Pidgin questions, refused nothing it shouldn't, and every answer shows its source. Next: native-speaker review to raise Hausa, Yorùbá and Igbo. AI Voter Desk: the law, in your language."** |

## Tips
- Keep each answer on screen for at least 2 seconds; zoom into the citation and the conflict panel.
- Say "prototype" once; don't claim INEC endorsement.
- If a shot fails (e.g. the free voice server is asleep), cut it; the rest stands on its own.
- Add captions (the video itself should be accessible), and put the live link on the final card.
