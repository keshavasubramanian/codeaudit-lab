# CodeAudit Lab — demo storyboard and narration script

Video: `recordings/codeaudit-lab-demo-with-audio.mp4`, **2:34 (154.3 s)**, 1920×1080, 30 fps, app sound only.
Every time below is measured from the recording itself: the beat log and the audio waveform. These are not targets.

Read the **Say** column in time with the **On screen** column. It is about 350 words, around 140 words a minute, so there's room to breathe. Times in brackets inside a line mark the moment to land a phrase on.

## Rubric map (Project 4 Part 1)

| Rubric line | Where it's covered | Seconds |
|---|---|---|
| The problem and its impact (30 pts) | Lines 1 (0:00–0:26): who has the problem, why it matters, what changes | ~26 s |
| Strength and substance of approach (40 pts) | Lines 2–6 (0:26–1:39): live demo of everything built, plus evidence from two testers | ~73 s |
| Your agent's role (10 pts) | Lines 7–8 (1:39–2:23): Crickey (idea → challenge → my call), Claude Code (built it → my call) | ~44 s |
| How clearly you make your case (20 pts) | Under 3 min, one idea per screen, Snapshot should reuse the same screens and wording | 2:34 total |
| What's next (assignment part 4) | Line 9 (2:23–2:34) | ~11 s |

## Script

| # | Time | On screen (what the viewer sees) | App sound | Say |
|---|---|---|---|---|
| 1 | **0:00 – 0:26** | 0:00 intro animation: AI-drafted code typed out, red pen circles line 31 → 0:05 Welcome page "CodeAudit Lab" → 0:13 scrolls to the scenario and the three challenges → 0:25 clicks **Start Code Audit** | 0:00.7–0:03.7 typing + pen scratches; 0:04.8–0:05.9 whoosh + chime | "Every CS student I know uses AI to write code. The problem is, we paste it in without really reading it, and AI code looks confident even when it's wrong. That's how bugs end up in real projects. We're taught to *write* code, not to *review* it. CodeAudit Lab is a thirty-minute exercise that builds that review habit." |
| 2 | **0:26 – 0:50** | 0:26 Audit page: requirements, 30-minute timer → 0:33 scrolls to the AI draft → **0:37.5 flags line 18** (red-pen loop) → **0:41 flags line 31** → 0:44 types a margin note → 0:49 submits | 0:37.5 pen scratch; 0:41.0 pen scratch | "You get real requirements and a Python function an AI drafted, with three bugs hidden in it. A timer keeps it to thirty minutes. You flag the lines that look wrong, [0:37] like line eighteen, [0:41] and line thirty-one, and write a note in your own words." |
| 3 | **0:50 – 1:02** | 0:50 Predict card: answers still hidden → ticks two checks → 1:02 clicks **Lock in my guess and reveal** | — | "Before you see any answers, you predict which of eight real tests the AI's code will fail, and lock in your guess." |
| 4 | **1:02 – 1:15** | 1:02 answer cards land one by one, numbers circled in red pen, "You flagged line 18 ✓" writes in | 1:02.7–1:05.0 three pen strokes (the draft's test ticks are underneath) | "Then the walkthrough comes in like a graded paper: each bug, why it matters, whether you caught it, and the fix. Meanwhile, the AI's draft is already running against the tests." |
| 5 | **1:15 – 1:27** | 1:15 test panel: prediction vs. result → 1:20 **"5 of 8 checks pass"** with the failures | — | "The draft passes five of eight. And you see how your guess compares: what you predicted, and what surprised you. No score, just feedback." |
| 6 | **1:27 – 1:39** | 1:27 pastes the corrected code → 1:30 **Run tests** → **1:31 checks tick in one by one** → **1:32 "8 of 8 checks pass", Reviewed ✓ stamp lands** | 1:30.7–1:32.0 eight ticks, then the stamp thud | "You fix it and rerun: real Python, right in the browser, nothing uploaded. [1:32] Eight of eight. Two CS students have tested it, and I changed the app the same day from their feedback." |
| 7 | **1:39 – 2:03** | 1:39 card "Crickey challenged the idea before anything was built"; points appear at **1:39, 1:44, 1:48, 1:53** | — | "I used Crickey as my thinking partner. It compared five ideas and recommended a mock technical interview. [1:44] I pushed back: would an interview actually help students *learn*? [1:48] Crickey agreed: interviews mostly test what you already know. [1:53] So I made the call: a guided audit where you find bugs, explain them and reflect. Crickey then helped me shape the challenge." |
| 8 | **2:03 – 2:23** | 2:03 card: real commit history + "I directed, Claude Code built and tested"; points appear at **2:03, 2:07, 2:11** | — | "Then I built it with Claude Code. Every change is in this history. When my testers asked for two changes, Claude suggested only the small one before the deadline. [2:09] I decided to do both, and to ship only if every test passed. [2:13] Eighty-three Python tests and twenty-nine browser tests passed." |
| 9 | **2:23 – 2:34** | 2:23 closing card: "An instructor willing to run it with a class." + codeaudit-lab.vercel.app | — | "What's next: I need an instructor willing to run this with a class, so I can measure whether students actually catch more bugs. Try it at codeaudit-lab dot vercel dot app." |

## Before you record

- **Everything said is true and on screen.** Two testers (not "students" in general), changes shipped the same day, the test counts and the commits are real. Nothing claims a measured learning effect.
- **Your own words.** Reword any line, but keep each one inside its time window. If a line runs long, cut words rather than speed up.
- **Crickey section (1:39–2:03):** the card is built from your own description of how you used Crickey. If you have a real screenshot or clip of the Crickey conversation, it's stronger evidence. Swap it in over this window, cut to the same 24 seconds.
- **Practice once against the video** with a timer: play the MP4 muted, read the script, and adjust.

## Merging your narration

Record your voice as one take (for example `narration.m4a`, starting at 0:00), then run:

```bash
ffmpeg -i recordings/codeaudit-lab-demo-with-audio.mp4 -i narration.m4a -filter_complex "[0:a]volume=0.7[app];[app][1:a]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k recordings/pitch-final.mp4
```

The app's sounds already peak at about −14 dBFS and sit silent most of the time. `volume=0.7` lowers them a little more so they stay under your voice. Lower it (for example to 0.5) if they compete with you, or raise it if they disappear.

## Beat log (raw, seconds from the start of the video)

| Beat | t (s) | |
|---|---|---|
| intro | 0.0 | opening animation |
| welcome | 5.0 | Welcome page |
| welcome-scroll | 13.2 | scenario + challenges |
| audit | 26.2 | Audit page |
| flag | 36.5 | flag line 18 (sound 37.5), line 31 (sound 41.0) |
| note | 44.2 | margin note typed |
| predict | 50.0 | predict card |
| reveal | 62.3 | lock-in, cards land |
| recap | 74.7 | 5 of 8 + recap |
| fix | 86.6 | paste the corrected code |
| tests | 90.9 | checks tick in |
| stamp | 92.2 | 8 of 8 + stamp |
| agent-crickey | 99.2 | Crickey card |
| agent-claude | 122.9 | Claude Code card |
| next | 143.2 | closing card |
| end | 154.2 | |

(The full log is also in `recordings/demo-beats.json`. The audio starts 0.245 s after the first video frame, and that offset is applied when muxing.)
