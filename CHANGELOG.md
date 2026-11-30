# Changelog

Each entry says what changed and **why**. Before Nov. 29, 2026 nobody outside the project had used the app. Since then two testers have sent written feedback (below); that is two people's self-reported impressions, not measured results.

## 2026-11-29 — Demo recording, pitch video, stamp placement

**What (implemented):**
- *Stamp beside the score:* the "Reviewed ✓" stamp now lands next to "8 of 8 checks pass" instead of at the top of the test panel. Before, it was off screen at the moment the last check ticked in. All 29 browser tests pass. **Not deployed yet:** the live site still shows the old position until the next deploy.
- *Demo recording* (`recordings/demo-playwright-script.ts`): Playwright drives the app and records it at 1920×1080, 30 fps, together with the app's own Web Audio output. The output is `recordings/codeaudit-lab-demo-with-audio.mp4` (2:34). `demo-storyboard.md` has the timed narration script, and `demo-verification.md` has the checks.
- *Pitch video* (`recordings/pitch-edit/`): the creator's selfie hook, tone-mapped from iPhone HDR to standard colour with Apple's `avconvert`. Then the demo with the creator's nine recorded voice clips, zooms, section chips and headline callouts. The Crickey section shows the creator's real Crickey chat in a phone frame. The output is `recordings/codeaudit-lab-pitch-final.mp4` (2:54, under the 3-minute limit).

**Why:** Project 4 Part 1 asks for a pitch of 3 minutes or less that shows what's built. A scripted recording keeps every screen and sound exactly in step with the narration.

**Limits:** the audio was checked by waveform and timing only, not by listening. The callouts are headlines written for the pitch, not transcripts of what was said. The overlays in the agent and closing sections were added in editing and are not part of the app.

## 2026-11-29 — Motion and texture pass

**What (implemented):**
- *Pen circle on flag:* flagging a line number draws a hand-drawn red loop around it, with the intro's pen-scratch sound.
- *Graded reveal:* after the prediction, the three answer cards land one by one like papers handed back. Each number gets circled in red pen. The "You flagged line N" / "Where to look" line writes itself in as an italic margin note, and a matched flag gets a stamped ✓. One pen stroke sounds per card.
- *Tests tick in:* results appear one check at a time ("Checking 3 of 8…") with a tick or scratch sound each; a failure you predicted gets a highlighter swipe. The prediction recap waits until all checks have shown.
- *8 of 8 stamp:* a "Reviewed ✓" rubber stamp lands on the test panel with a thud sound.
- *Paper grain* on the desk and every sheet: inline SVG noise, no extra download.
- *Page turn* between steps; the active step's underline inks across; finished steps' ✓ pops in.
- *Timer urgency:* in the last 5 minutes the timer pill pulses once a minute, and once more at time's up.

**Why:** these moments make the red-pen metaphor from the intro continue through the whole activity, and they make the most technical part (real tests running in the browser) visibly happen instead of appearing instantly. All animations are one-shot, on actions, never looping during reading, and celebrate fixing the code, not a score.

**Accessibility:** with the OS "reduce motion" setting, every animation is off, results appear at once and no reveal sounds play. The results region is marked busy while ticking so screen readers announce the final result once. Not tested with a real screen reader.

**Tests:** 3 new Playwright tests (ticking and the stamp only on an all-pass run, pen circle on flag/unflag, reduced motion has no animations); 29 in total.

## 2026-11-29 — Changes from the first two testers' feedback

**Feedback received (two testers from the creator's computer-science circle, written replies, not a study):**
- *Tester A* (shared-bill challenge) reported catching all three bugs without hints and passing 8 of 8 with their fix. Their critique: the bugs looked planted, not like real AI output. The docstring contradicted the tip line, the empty-list crash had no guard at all, and the code had no type hints or polish.
- *Tester B* (RSVP challenge) said running the tests was the best part, that seeing their slow version take about 359 ms against 2 ms for the reference made the performance bug click, and that they would recommend it to a classmate. Their critique: the prediction came after the walkthrough, when the answers were already on screen.

**What changed (implemented):**
1. *Prediction moved before the reveal (Tester B).* Guided Review now opens with only the prediction card. The three answer cards, the before/after diff, the "also flagged" note, the facilitator answer key and the Continue button stay hidden until the student locks in a guess or skips. Locking in reveals the walkthrough and runs the untouched AI draft automatically in the test panel, where the recap appears. Sessions that had already started editing are treated as revealed.
2. *Shared-bill draft rewritten to look like real AI code (Tester A).*
   - Type hints and a Google-style docstring.
   - The docstring now *agrees* with the buggy tip line ("tip on the post-tax total"), so the bug can only be caught against requirement 1, not against the comment.
   - The empty-list guard now exists but sits after `divmod(..., len(names))`, so it never runs.
   - The float-cents bug is unchanged; hint 3 now points at testing requirement 3 by hand.
   - Same three issues and same 8 checks; the flawed draft still fails exactly one check per issue.

**Why:** the point of the activity is to practise reviewing AI code. Bugs that announce themselves teach spotting contradictions, not reviewing against a spec. A guess made after reading the answers isn't a prediction.

**Not done (planned):** the same realism pass for the RSVP and grade-average drafts. Tester A's optional fourth bug (`round()` per share, so shares stop adding up) is also left out, because each challenge is built around exactly three issues. Neither tester has tried the changed version yet.

## 2026-11-27 — Predict before you test

**What (implemented):** the fix-and-test panel now starts with "which checks do you think the AI draft will fail?" (tick boxes, skippable). After the first run of the untouched draft, a neutral recap compares the guess with the result and the comparison is saved and included in the feedback summary.

**Why:** a TA's review (Nov. 25) recommended prioritising the interactive test runner over more challenges and having students predict outcomes before testing their assumptions. Predicting first turns the tests from a score-checker into a way to check your own mental model of the code. The prediction data will also show, once real students use it, how well people predict where AI code fails.

**Limits:** expert feedback, not student testing; the effect on learning is untested. Skipping is allowed, so some students will skip.

## 2026-11-25 — Intro: no start card, sound always on

**What:** removed the "Begin (with sound) / Begin without sound" start card and the sound on/off switch. The intro opens immediately on every visit and always uses sound; "Replay intro" stays in the header.
**Why:** the start card was an extra step before the product, and the creator wants the animation and sound to be part of every visit.
**Limit:** browsers block audio until the first click, tap or key press, so a first visit starts silent and sound joins on that interaction (the "Tap for sound" button was removed on Nov. 29 at the creator's request; there is no sound control now).

## 2026-11-25 — Production hardening round (not yet deployed)

**What (implemented, on branch `integrate/wave1`):** three challenges (RSVP, shared bill, grade average) with a chooser; 30-minute advisory audit timer; flagged-line feedback, resume, before/after confidence question; CodeMirror editor; click-to-begin start card for reliable sound; contrast and focus fixes; self-hosted Pyodide (no CDN) and strict security headers; 20 Playwright tests and a CI workflow (written, not yet run). Also fixed: phone-width sideways scrolling on the review page (an older bug), and a new bug where answering the confidence question hid "Start Code Audit".

**Why:**
1. *Reliability:* the fix-and-test panel depended on a third-party CDN that campus networks may block; Python is now served by the app itself.
2. *Safety:* security headers limit what the page can load or be embedded in.
3. *Confidence in changes:* automated browser tests replace manual click-throughs, and caught two real bugs during integration.
4. *Learning:* more challenges and line-level feedback give students more practice and more specific feedback; the confidence question gives a simple, honest before/after signal to collect once real students try it.
5. *Pacing:* a visible but non-blocking timer matches the "about 30 minutes" promise on the Welcome page.

**How:** six subagents worked in parallel, each in its own git worktree and branch, then a seventh added challenges on top of the merged result. Every branch was merged, re-tested and checked in a browser by hand.

**Known limits:** no student has used any of it; headers not yet checked on Vercel; CI never run (no GitHub remote); no screen-reader testing; Safari/Firefox/real phones untested.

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
