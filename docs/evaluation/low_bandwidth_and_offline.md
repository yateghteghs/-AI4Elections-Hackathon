# Low-bandwidth and offline test (28 November 2026)

**Method.** The built site (`dist/`) was served locally with gzip compression, as Vercel serves it.
Chromium (Playwright) loaded it from scratch, with network conditions emulated through the
DevTools protocol and the CPU slowed 4x to approximate a low-end Android phone (360x740 screen).
"Ready to ask" = the question box and example questions are usable. Script:
`/tmp/.../offline_test.js` (reproduced in docs/evaluation/README.md).

| Network (emulated) | Data transferred | Page shown | Ready to ask | Time to answer (4x slower CPU) |
|---|---|---|---|---|
| 2G: 250 kbps down, 300 ms latency | 283 KB | 4.8 s | 4.9 s | 0.24 s |
| Slow 3G: 400 kbps, 400 ms | 283 KB | 3.7 s | 3.7 s | 0.29 s |
| Fast 3G: 1.6 Mbps, 150 ms | 283 KB | 1.2 s | 1.2 s | 0.34 s |

- Answers are computed on the phone from files it already has, so once the page has loaded,
  asking a question needs **no data at all**.
- **Offline after the first visit:** a service worker stores 13 files (app, Act, INEC guidance,
  languages, privacy and terms pages). With the connection cut, the page reloads, answers
  questions (including the s. 47(3) conflict panel) and shows a notice in the chosen language.
  Voice input, sharing flags with the review team and logging resume when the connection returns
  (flags are always kept on the device).
- The app can be installed to the home screen (web app manifest and icons).

**Limits of this test.** Emulated, not measured on a real low-end phone or a real 2G network;
real networks add packet loss and variable latency. A test on a real entry-level Android phone
(e.g. 1-2 GB RAM) on a Nigerian 2G/3G connection is still needed.
