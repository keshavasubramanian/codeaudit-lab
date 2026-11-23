# CodeAudit Lab (Version One Prototype)

A 30-minute guided learning experience for ASU HDA 294. Students audit an
intentionally-flawed, AI-drafted Python function, log their own findings, then
see a guided reveal of the real issues and reflect on what they learned.

This is an **educational exercise prototype**, not a graded assessment and not
affiliated with or endorsed by ASU.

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
- All progress persisted to `localStorage` only; no accounts, no analytics, no network calls
- Python reference implementations (flawed + fixed) with an automated `pytest` suite

**Implemented in the redesign (branch `redesign`):**
- "Red-pen editorial" visual design: warm paper, EB Garamond / Inter / JetBrains Mono (self-hosted in `public/fonts`, SIL OFL), one red-pen accent, light and dark variants
- Opening motion graphic: the flawed function types in and a red pen marks the three issues, then the title lands. Plays on every page load, has a "Skip intro" button, can be replayed from the header, has optional synthesized sound (typing ticks, pen scratches, a soft chime; Web Audio, no audio files; on/off toggle remembered; browsers may keep it silent until the visitor interacts), and never plays with the OS "reduce motion" setting on. Phones get a shorter, cropped version.
- The intro was designed as a HyperFrames composition in `videos/codeaudit-intro/` (passes `hyperframes check` with no errors) and ported to `src/components/Intro.tsx` with the same timeline
- Two-column audit (code stays in view while you write notes), flagged lines get a wavy red underline, real line-by-line red/green diff in the Guided Review

**Not implemented / not done yet:**
- No MP4 of the intro has been rendered (the composition can be rendered with `npx hyperframes render`, see below)
- Reduced-motion behavior was not tested in a browser (code path only)

**Not implemented (explicitly out of scope for Version One):**
- No backend, authentication, or database
- No live AI API integration — the "AI-assisted" framing is fictional scenario text only
- No deployment has been performed; see "Deploying" below for how you'd do it yourself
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

- `npm run build` — succeeded, no TypeScript errors, output bundle ~75 KB gzipped.
- `python3 -m pytest python/tests -v` — **15 passed, 0 failed**.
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

## Deploying (not yet done)

No deployment has been performed. To put this online yourself:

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

Either way, you'll get a shareable public URL after you run the command and
follow its prompts — this document does not claim one already exists.

## Project structure

```
codeaudit-lab/
├── src/
│   ├── components/      # Welcome, CodeAudit, GuidedReview, Reflection, Completion, FacilitatorPanel, StepProgress
│   ├── data/             # challenge.ts (code + answer key), facilitator.ts
│   ├── hooks/            # useSessionState.ts (localStorage-backed state)
│   ├── types.ts
│   ├── App.tsx
│   └── App.css / index.css
├── python/
│   ├── flawed.py
│   ├── fixed.py
│   └── tests/test_allocate_event_spots.py
└── README.md
```
