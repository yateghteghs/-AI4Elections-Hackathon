# Browser tests (Playwright + Chromium)

Each script takes the built site folder and an output folder for screenshots:

```bash
node ai4elections-prototype/scripts/build_web.js
node ai4elections-prototype/tests/browser/offline_and_bandwidth.js "$PWD/dist" /tmp
```

| Script | Checks |
|---|---|
| `offline_and_bandwidth.js` | service worker caches the app; answers offline; load times on emulated 2G / slow 3G / fast 3G with 4x CPU slowdown |
| `languages_ui.js` | language menu, translated interface, draft/pending notices, Tiv fallback |
| `listen_controls.js` | read-aloud voice ranking, Slow/Normal/Fast, voice menu, resume on change (simulated speech engine) |
| `voice_input.js` | 🎤 Speak end to end with a fake microphone; needs the speech service running locally with `ASR_FAKE=1` on port 7861 and `asrUrl` set in `dist/config.js` |
| `review_desk.js` | Review Desk demo mode, sign-in flow and flag triage against a mocked Supabase |
| `team_panel.js` | Team panel (invite, role change, remove) against a mocked `/api/team` |
| `accessibility.js` | axe-core WCAG 2.2 AA scan of every page in light and dark mode |
