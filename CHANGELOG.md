# Changelog

Each entry says what changed and **why**. Nothing here reports results from real students; none have used the app yet.

## 2026-11-24 — In-browser "Fix it, then run the tests" panel

**What (implemented, deployed to https://codeaudit-lab.vercel.app/):**
- Optional panel on the Guided Review page: edit the AI draft, run 8 checks, see which of the three issues still fails.
- Python runs in the browser via Pyodide 0.27.7 in a Web Worker (downloaded from the jsDelivr CDN on first run), with an 8 s limit per run.
- The latest score is saved with the session and added to the copyable feedback summary.
- `src/lab/harness.py` holds the checks; `python/tests/test_harness.py` verifies offline that the flawed code fails exactly one check per issue and the fixed code passes all 8.
- Privacy text, facilitator notes and README updated (CDN download disclosed; code is never uploaded).

**Why:**
1. *Learning:* students could only write opinions and read the answer key. Verifying a fix by running tests is the core habit for reviewing AI-generated code, so the panel lets them practise it.
2. *Privacy and cost:* no backend, login or paid API, so running Python locally keeps student code on their device and costs nothing.
3. *Context (planned, not submitted):* built while preparing a possible entry to the EDU.FYI / AWS Problem Solvers Program via the HDA 294 submission, due Sunday, Nov. 29, 2026.

**Known limits:** no student has tried it; effect on learning unmeasured; not tested with a screen reader, Safari, Firefox or a real phone; needs access to cdn.jsdelivr.net.

## Earlier work (summary)
- Version One: 5-step guided flow, flawed-function audit, answer key, reflection, local-only storage.
- Review fixes: answer key hidden until Guided Review, back navigation, clearer privacy wording.
- Red-pen editorial redesign, HyperFrames-designed intro with optional synthesized sound, replay button, home link, intro on every load.
