# CodeAudit Lab (Version One Prototype)

A 30-minute guided learning experience for ASU HDA 294. Students audit an
intentionally-flawed, AI-drafted Python function, log their own findings, then
see a guided reveal of the real issues and reflect on what they learned.

This is an **educational exercise prototype**, not a graded assessment and not
affiliated with or endorsed by ASU.

## Why the fix-and-test panel exists

**The gap it closes (implemented):** before this change a student could only *write opinions* about the
AI draft and then read the answer key. Nothing let them check a fix. In real work, the habit that
separates reviewing AI code from trusting it is *verification*: change the code, run the tests, read the
failures. The panel lets a student try a fix and see which of the three defects is still failing.

**Why in the browser (design decision):** the app has no backend, login or paid AI API, and student code
should not leave their device. Running Python locally (Pyodide, in a Web Worker) keeps that privacy story
and costs nothing to run.

**Context (planned, not done):** this was built while preparing to enter the optional EDU.FYI / AWS
Problem Solvers Program via the HDA 294 submission (deadline Sunday, Nov. 29, 2026). Nothing has been
submitted yet, and no outcome is implied.

**What is NOT shown:** that the panel improves learning. That is a hypothesis; no student has used it yet.
See "Not implemented / not done yet" below.

## Status: implemented vs. planned

**Implemented in this prototype:**
- Full 5-step flow: Welcome → Code Audit → Guided Review → Reflection → Completion
- Line-clickable code panel over the exact flawed `allocate_event_spots` function
- Three free-text issue-entry cards (problem / explanation / fix) per student
- Three individually-revealable hints
- Guided reveal of the three real issues, each with affected code, explanation, and fix
- Before/after code comparison
- Five reflection questions (free text + 1–5 usefulness scale)
- Completion screen with "Copy feedback summary" and "Reset session"
- Facilitator panel (schedule, ground rules, Socratic questions, answer key, feedback-collection note), hidden from the main student flow behind a toggle
- All progress persisted to `localStorage` only; no accounts, no analytics, no server. (The one network request is the optional Python download described below.)
- Python reference implementations (flawed + fixed) with an automated `pytest` suite

**Implemented in the redesign (branch `redesign`):**
- "Red-pen editorial" visual design: warm paper, EB Garamond / Inter / JetBrains Mono (self-hosted in `public/fonts`, SIL OFL), one red-pen accent, light and dark variants
- Opening motion graphic: the flawed function types in and a red pen marks the three issues, then the title lands. Plays on every page load, has a "Skip intro" button, can be replayed from the header, has synthesized sound (typing ticks, pen scratches, a soft chime; Web Audio, no audio files; always on, see the Nov. 25 note below), and never plays with the OS "reduce motion" setting on. Phones get a shorter, cropped version.
- The intro was designed as a HyperFrames composition in `videos/codeaudit-intro/` (passes `hyperframes check` with no errors) and ported to `src/components/Intro.tsx` with the same timeline
- Two-column audit (code stays in view while you write notes), flagged lines get a wavy red underline, real line-by-line red/green diff in the Guided Review

**Implemented: "Fix it, then run the tests" (in-browser Python):**
- Optional panel on the Guided Review page: the student edits the AI draft and runs 8 checks against it. Each check is tagged with the issue it proves (negative capacity, dedupe-before-sort, quadratic lookups), and failures show the expected vs actual output
- Python runs in the browser with [Pyodide](https://pyodide.org) 0.27.7 (CPython compiled to WebAssembly) inside a Web Worker, so the page never freezes. Student code gets an 8 s limit; an infinite loop is stopped and the next run starts a fresh worker
- Pyodide (~10 MB) is self-hosted: installed from npm, copied to `public/pyodide/0.27.7/` by `scripts/copy-pyodide.mjs` before `dev`/`build`, and downloaded from this same site only when the student first clicks "Run tests". No third-party CDN. The student's code is never uploaded; it runs on their device
- The speed check times the student's code against a known-good reference *on the same machine*, so a slow laptop doesn't fail a correct answer
- The checks live in `src/lab/harness.py` (one set per challenge); `python/tests/test_harness.py` verifies offline, for every challenge, that the flawed code fails exactly one check per issue and the fixed code passes all 8
- The latest score is saved with the session and appears in the copyable feedback summary

**Implemented (Nov. 25, 2026 — "production hardening" round, built by parallel subagents and merged/verified by hand):**
- **Three challenges**, chosen on Welcome before starting: event RSVP allocation (original), splitting a shared bill (empty list, tip charged on tax, float-cents truncation), and a late-penalised grade average (divide-by-zero after drop, drop-before-penalty ordering, mutating the caller's data). Switching mid-way is only via "Start over"
- **30-minute advisory timer** on the Code Audit page, counted from "Start" (`AUDIT_TIMER_MINUTES` in `src/lib/auditTimer.ts`). Never blocks or submits; screen-reader announcements at 10/5/1 min and time up; Hide/Show toggle
- **Learning feedback:** Guided Review shows which flagged lines matched each planted issue and lists other flagged lines neutrally (no score). "Continue where you left off" / "Start over" on Welcome. Optional 1–5 confidence question before (Welcome) and after (Reflection), shown as "before → after" in the summary
- **CodeMirror 6 editor** in the fix-and-test panel (lazy-loaded; syntax colours from the theme tokens; Tab deliberately not captured so keyboard users can leave; Ctrl/Cmd+] indents; plain textarea fallback)
- **Intro sound is always on** (no on/off switch; the earlier "Click to begin" start card was removed on request). Browsers block audio on a first visit until the visitor clicks, taps or presses a key, so the animation starts silently and sound joins on that first interaction; there is no sound button. "Replay intro" always plays with sound. Checked with a simulated autoplay block in headless Chrome, not in Safari/Firefox or on a phone
- **Accessibility:** removed opacity that pushed small labels below WCAG AA (computed ratios now ≥ 4.5:1 in both themes), visible focus ring on text areas. Not tested with a real screen reader
- **Security headers** in `vercel.json`: strict Content-Security-Policy (`'self'` only, plus `'wasm-unsafe-eval'` for Pyodide and inline styles), nosniff, referrer and permissions policies, frame blocking, long caching for hashed assets and the versioned Pyodide folder. Checked locally with the same headers in headless Chrome; **not yet checked on the live Vercel site**
- **Automated tests:** 80 pytest tests and 20 Playwright end-to-end tests (full flow, answer-key gating, reload, reset, start card, every challenge's fix panel, no sideways scrolling at 375 px on every step). Run with `npm run test:e2e` (uses installed Google Chrome locally)
- **CI (written, not yet run):** `.github/workflows/ci.yml` runs lint, build, pytest and Playwright. The repo has no GitHub remote yet, so it has never run

**Implemented (Nov. 27, 2026 — "predict before you test", from expert feedback):**
- In the fix-and-test panel, the student first guesses which of the 8 checks the AI draft will fail (tick boxes; "Skip prediction" keeps it optional), then the draft runs. A recap compares guess and result neutrally ("You predicted 2 of the 3 checks that fail. 1 failure came as a surprise."), with no score
- The guess and the first-run result are saved with the session (a refresh keeps them; editing the code later does not rewrite them) and appear in the copyable feedback summary
- Why: a TA who reviewed the app (Nov. 25) recommended prioritising the interactive test runner and having students predict outcomes before testing their assumptions. Predicting first makes students reason about the code instead of using the tests as a slot machine, and the gap between guess and result is where the learning is. This is expert feedback, not student testing
- Check names are listed in each challenge's data so the step works before Python loads; a pytest fails if they drift from `src/lab/harness.py`
- Tests: 83 pytest, 26 Playwright (adds guess-and-compare, perfect guess, skip, other challenges, resume-while-editing, 375 px layout)

**Implemented (Nov. 29, 2026 — from the first two testers' written feedback, see CHANGELOG):**
- The prediction now comes **before** the walkthrough. Guided Review opens with only the prediction card; the answers, diff, facilitator answer key and Continue button appear once the student locks in or skips. Locking in runs the untouched draft automatically
- The shared-bill draft was rewritten to look like real AI output. It has type hints and a polished docstring that agrees with the buggy tip line, so the bug has to be caught against the requirements. Its empty-list guard sits one line too late to help. Still three issues and 8 checks
- Tests: 83 pytest and 26 Playwright, updated for the new order (answers hidden before the guess, revealed after) and the new bill line numbers

**Implemented (Nov. 29, 2026 — motion and texture pass):** red-pen circle when flagging a line; answer cards handed back one by one with circled numbers and self-writing margin notes; test results tick in one by one with a highlighter on correctly predicted failures; a "Reviewed ✓" stamp at 8 of 8; paper grain; page-turn transitions; an inked step underline; a once-a-minute timer pulse in the last 5 minutes. All off under the OS reduced-motion setting. 29 Playwright tests. Not tried by testers yet.

**Not implemented / not done yet:**
- Real use so far is two testers' written feedback (self-reported, not measured). Neither has tried the Nov. 29 changes yet
- Prediction accuracy and any effect on learning have not been measured; no data on timer usefulness or confidence change
- Realism pass for the RSVP and grade-average drafts (type hints, bugs hidden the way real AI hides them): **planned**
- Error reporting and an instructor dashboard: **planned only**, both need a decision on privacy and a backend or outside service
- The facilitator's Socratic questions are still written around the RSVP challenge
- The fix-and-test panel has not been tried by any student yet; no data on whether it improves learning
- Screen-reader behaviour of the test results (an `aria-live` region) has not been tested with a real screen reader
- No MP4 of the intro has been rendered (the composition can be rendered with `npx hyperframes render`, see below)
- Reduced-motion behavior was not tested in a browser (code path only)

**Not implemented (explicitly out of scope for Version One):**
- No backend, authentication, or database
- No live AI API integration — the "AI-assisted" framing is fictional scenario text only
- No clickable-line → auto-fill-issue-card linking (lines can be flagged, but flagging is independent of the text findings, per the spec's priority on the text-entry workflow)

## Demo and pitch videos

- `recordings/codeaudit-lab-demo-with-audio.mp4`: a 2:34 scripted demo of the full flow, with the app's own sounds and no narration. It's re-created by `node recordings/demo-playwright-script.ts --local`, and `demo-storyboard.md` has the timed script.
- `recordings/codeaudit-lab-pitch-final.mp4`: the 2:54 Project 4 Part 1 pitch, with the creator's voice over the demo, a selfie hook and the real Crickey chat. It's built by `recordings/pitch-edit/render-pitch.ts`, which needs the creator's own voice clips; those aren't in the repo.
- Both were recorded from a local production build with the stamp-beside-score change, which has since been deployed, so the live site matches the videos.

## Running the app locally

```bash
npm install
npm run dev        # also copies the Pyodide runtime into public/pyodide/
```

Tests:

```bash
npm run test:e2e   # Playwright, uses your installed Google Chrome
cd python && python3 -m pytest -q
```

Then open the URL Vite prints (typically `http://localhost:5173`).

To build a production bundle:

```bash
npm run build
npm run preview
```

## Running the Python tests

The Python challenge code lives in `python/` and is independent of the web app.

```bash
cd python
python3 -m pip install pytest
python3 -m pytest tests/ -v
```

`python/flawed.py` is the exact intentionally-buggy function shown to students;
`python/fixed.py` is the corrected version. The test suite
(`python/tests/test_allocate_event_spots.py`) asserts that:
- `fixed.allocate_event_spots` passes every required case (normal order, negative
  capacity, out-of-order duplicates, zero capacity, empty requests, stable
  timestamp ties, and non-mutation of input).
- `flawed.allocate_event_spots` **fails** the negative-capacity and
  out-of-order-duplicate cases — demonstrating the two bugs students are meant
  to find — while still passing a simple normal-case check (the bugs are edge
  cases, not blanket breakage).

## What was actually executed (as of this build)

- Latest round (Nov. 25, 2026): `npm run build` and `npm run lint` clean; `pytest` **80 passed**; `npx playwright test` **20 passed**. Main bundle ~112 KB gzipped; the CodeMirror editor is a separate ~125 KB gzipped chunk loaded only on Guided Review; Pyodide (~15 MB on disk) loads only on "Run tests".
- Earlier: `npm run build` — main bundle ~109 KB gzipped; `pytest` 19 passed.
- Fix-and-test panel, checked by hand in a desktop and a 375 px-wide browser preview: the AI draft scores 5/8, fixing only negative capacity gives 6/8, the full fix gives 8/8, a syntax error is reported, an infinite loop is stopped after 8 s and the next run recovers.
- Manually walked the full student flow (Welcome → Audit → flag a line → fill an
  issue → reveal a hint → submit → Guided Review → Reflection → Finish →
  Completion → Copy feedback summary → Reset session) in a browser preview; all
  controls worked and reset correctly returned to Welcome.
- Version One had no automated end-to-end tests; Playwright tests were added later (see above).

No usage data, participant responses, or evaluation metrics have been collected
or fabricated — this README only reports what was run during development, not
results from real students.

## The intro motion graphic (HyperFrames source)

`videos/codeaudit-intro/index.html` is the 8.5 s, 1920×1080 source composition. To preview or
render it (needs Node 22+, FFmpeg, Chrome):

```bash
cd videos/codeaudit-intro
node ../../.claude/skills/hyperframes/scripts/plugin-cli.mjs preview
node ../../.claude/skills/hyperframes/scripts/plugin-cli.mjs render --quality delivery -o renders/intro.mp4
```

Set `HYPERFRAMES_NO_TELEMETRY=1` to turn off the CLI's usage telemetry.

## Deploying

The app is deployed on Vercel at https://codeaudit-lab.vercel.app/. Check the live site to see which version it is running; the fix-and-test panel goes live only after the next deploy. To deploy your own copy:

**Vercel**
```bash
npm i -g vercel
vercel
```
Accept the defaults (Vite framework preset is auto-detected).

**Netlify**
```bash
npm i -g netlify-cli
netlify deploy --build
```
Build command: `npm run build`, publish directory: `dist`.


## Project structure

```
codeaudit-lab/
├── src/
│   ├── components/      # Welcome, CodeAudit, GuidedReview, Reflection, Completion, FacilitatorPanel, StepProgress
│   ├── data/             # challenge.ts (code + answer key), facilitator.ts
│   ├── hooks/            # useSessionState.ts (localStorage-backed state)
│   ├── lab/              # harness.py (browser test checks), pyodide.worker.ts, runner.ts
│   ├── lib/              # diff.ts, sfx.ts
│   ├── types.ts
│   ├── App.tsx
│   └── App.css / index.css
├── python/
│   ├── flawed.py
│   ├── fixed.py
│   └── tests/            # test_allocate_event_spots.py, test_harness.py
└── README.md
```
