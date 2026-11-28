# Accessibility audit: WCAG 2.2 AA (28 November 2026)

## Automated scan (axe-core 4.10.2)
Rules tagged WCAG 2.0/2.1/2.2 A and AA, phone-sized screen (390 px), **light and dark mode**.
Script: `ai4elections-prototype/tests/browser/accessibility.js`; raw results: `accessibility_axe_results.json`.

| Page | Light | Dark |
|---|---|---|
| Main page with two answers, conflict panel, flag form and all sources expanded | 0 violations | 0 violations |
| Main page in Yorùbá with a refusal | 0 | 0 |
| Review Desk (demo data: tiles, chart, tables, flags) | 0 | 0 |
| Review Desk sign-in | 0 | 0 |
| Privacy notice | 0 | 0 |
| Terms of use | 0 | 0 |

Fixed during the audit: the Review Desk chart scrolls sideways on small screens and could not be
reached by keyboard (now a focusable, labelled region; its numbers are also in a table).

## Checks axe-core cannot fully automate
Script: `ai4elections-prototype/tests/browser/accessibility_manual.js`.

| WCAG 2.2 criterion | Result |
|---|---|
| 2.5.8 Target size (minimum 24x24 px) | Pass on all pages (fixed: "Open PDF page", footer links and dashboard toggles were 20 px tall) |
| 1.4.10 Reflow at 320 px wide | Pass on all pages: no sideways scrolling |
| 2.1.1 Keyboard | Pass: type a question, Enter to ask, Tab reaches Listen, speed, sources, 👍/👎 and Flag in order |
| 2.4.7 Focus visible | Pass: every focused control shows an outline |
| 1.4.3 Contrast | Pass in both themes (axe); the question box was checked by hand (near-black on near-white) |
| 3.1.1 / 3.1.2 Language of page | `<html lang>` follows the chosen language (en, pcm, yo, ig, ha, tiv) |
| 4.1.3 Status messages | Answers, voice-input status and "Listen" notes are announced via `aria-live` regions |

## Also supports
- Read-aloud of every answer (Slow/Normal/Fast, choice of voice) for low-literacy and visually impaired users.
- Voice input (🎤 Speak) in Yorùbá, Hausa, Igbo and Nigerian English (when the speech service is set up).
- Light and dark themes follow the phone's setting.

## Not yet done (needed before real use)
- Testing with real screen readers (TalkBack on Android, VoiceOver on iPhone) by blind or low-vision users.
- Usability sessions with voters from the target groups (older voters, low-literacy, persons with disabilities), with consent.
- Plain-language review of the quoted legal text: the Act's wording is long and formal; AIVD quotes it unchanged.
