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
- Opening motion graphic: the flawed function types in and a red pen marks the three issues, then the title lands. Plays on every page load, has a "Skip intro" button, can be replayed from the header, has optional synthesized sound (typing ticks, pen scratches, a soft chime; Web Audio, no audio files; on/off toggle remembered; browsers may keep it silent until the visitor interacts), and never plays with the OS "reduce motion" setting on. Phones get a shorter, cropped version.
- The intro was designed as a HyperFrames composition in `videos/codeaudit-intro/` (passes `hyperframes check` with no errors) and ported to `src/components/Intro.tsx` with the same timeline
- Two-column audit (code stays in view while you write notes), flagged lines get a wavy red underline, real line-by-line red/green diff in the Guided Review

**Implemented: "Fix it, then run the tests" (in-browser Python):**
- Optional panel on the Guided Review page: the student edits the AI draft and runs 8 checks against it. Each check is tagged with the issue it proves (negative capacity, dedupe-before-sort, quadratic lookups), and failures show the expected vs actual output
- Python runs in the browser with [Pyodide](https://pyodide.org) 0.27.7 (CPython compiled to WebAssembly) inside a Web Worker, so the page never freezes. Student code gets an 8 s limit; an infinite loop is stopped and the next run starts a fresh worker
- Pyodide (~10 MB) is downloaded from the jsDelivr CDN only when the student first clicks "Run tests". The student's code is never uploaded; it runs on their device
- The speed check times the student's code against a known-good reference *on the same machine*, so a slow laptop doesn't fail a correct answer
- The checks live in `src/lab/harness.py`; `python/tests/test_harness.py` verifies offline that the flawed code fails exactly one check per issue and the fixed code passes all 8
- The latest score is saved with the session and appears in the copyable feedback summary

**Not implemented / not done yet:**
- The fix-and-test panel has not been tried by any student yet; no data on whether it improves learning
- Screen-reader behaviour of the test results (an `aria-live` region) has not been tested with a real screen reader
- No MP4 of the intro has been rendered (the composition can be rendered with `npx hyperframes render`, see below)
- Reduced-motion behavior was not tested in a browser (code path only)

**Not implemented (explicitly out of scope for Version One):**
- No backend, authentication, or database
- No live AI API integration — the "AI-assisted" framing is fictional scenario text only
- No clickable-line → auto-fill-issue-card linking (lines can be flagged, but flagging is independent of the text findings, per the spec's priority on the text-entry workflow)

## Running the app locally

```bash
npm install
npm run dev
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

- `npm run build` — succeeded, no TypeScript errors, main bundle ~109 KB gzipped (most of it GSAP and React) plus a 5.5 KB worker file; Pyodide is not bundled.
- `python3 -m pytest python/tests -v` — **19 passed, 0 failed** (15 challenge tests + 4 harness tests).
- Fix-and-test panel, checked by hand in a desktop and a 375 px-wide browser preview: the AI draft scores 5/8, fixing only negative capacity gives 6/8, the full fix gives 8/8, a syntax error is reported, an infinite loop is stopped after 8 s and the next run recovers.
- Manually walked the full student flow (Welcome → Audit → flag a line → fill an
  issue → reveal a hint → submit → Guided Review → Reflection → Finish →
  Completion → Copy feedback summary → Reset session) in a browser preview; all
  controls worked and reset correctly returned to Welcome.
- No automated end-to-end (e.g. Playwright) tests were written for Version One —
  verification was manual, per the "smallest complete, usable prototype first"
  priority in the spec.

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
