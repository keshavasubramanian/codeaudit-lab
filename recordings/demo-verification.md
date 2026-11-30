# Demo recording — verification report

File: `recordings/codeaudit-lab-demo-with-audio.mp4`. Recorded with `node recordings/demo-playwright-script.ts --local` on Nov 29, 2026.

## Results

| Check | Requirement | Measured (ffprobe / ffmpeg) | Pass |
|---|---|---|---|
| Duration | 150–165 s, never over 180 | **154.33 s** (video 154.333, audio 154.331) | ✅ |
| Resolution | 1920 × 1080 | **1920 × 1080**, captured at real 1920-px device resolution, not upscaled | ✅ |
| Frame rate | 30 fps | **30/1** constant, 4,630 frames | ✅ |
| Video codec | H.264 | **H.264 High**, yuv420p, TV range, `avc1` | ✅ |
| Audio codec | AAC | **AAC-LC**, 48 kHz stereo, 192 kb/s target | ✅ |
| Audio track present | yes | yes, the app's sound effects, no narration or music | ✅ |
| Decodes cleanly | — | full decode with `ffmpeg -v error … -f null -`: no errors | ✅ |
| Level under narration | audible, not overpowering | peak **−13.7 dBFS**, mean −38.5 dB, silent between effects | ✅ |
| Container | MP4 | `isom`, `+faststart` (plays before fully downloaded) | ✅ |

## Is the audio the app's own sound?

Yes. Playwright's video has no audio track, so the script captures audio inside the page. It wraps `AudioNode.connect`, and whatever the app connects to the speakers (`AudioContext.destination`) is also connected to a `MediaStreamAudioDestinationNode`, which a `MediaRecorder` records. The signal is the app's real Web Audio output, tapped at the point where it leaves the page. Nothing is synthesized, replaced or added. One difference from a system-level recording: it doesn't pass through the operating system's mixer, so it contains no other system sounds.

**Autoplay:** Chrome was launched with `--autoplay-policy=no-user-gesture-required`. That way the intro sound plays from the first frame, the same as it does for a visitor whose browser has already allowed sound (for example after pressing Replay intro). Without it, a cold load stays silent until the first click.

## Where the sounds are (from the waveform)

Silence detection (−50 dB, 0.35 s) and peak levels in 0.1 s windows on the final MP4:

| Time | Sound | Matches on screen |
|---|---|---|
| 0.6–1.8 s | typing ticks, peaks −14 to −16 dB | code rows typing out in the intro |
| 2.0–3.6 s | pen scratches, −13 dB | red pen circling line 31 and writing "capacity = −1 ?" (frame at 2.5 s shows the loop drawn and the note being written) |
| 4.8–6.4 s | whoosh, then chime decaying to −73 dB | intro exits to the Welcome page |
| 37.5 s | pen scratch | flag line 18 |
| 41.0 s | pen scratch | flag line 31 |
| 62.7–65.0 s | three pen strokes, plus the AI draft's 8 test ticks underneath | answer cards landing (the draft runs as soon as the guess is locked in) |
| 90.83–92.03 s | 8 ticks about 0.15 s apart, peaks −14 to −20 dB | checks ticking in, "Checking 1 of 8…" up to 8 |
| 92.07 s | stamp thud | "Reviewed ✓" lands beside "8 of 8 checks pass" |

## Sync

- **Dry run:** the flag click sound started at 30.16 s. In the 30 fps frames, line 18 switches to flagged at 30.17 s and the pen loop starts drawing right after, so the sound and the picture are within one frame (about 33 ms).
- **Final:** the 8 tick sounds (90.83–92.03 s) line up with frames showing "Checking 1 of 8…" counting up to 8 in the same window. The stamp thud at 92.07 s matches the frame where the stamp appears.
- **How sync is kept:** frames carry Chrome's wall-clock timestamps, and the audio recorder notes its own start time. The 0.245 s difference is applied with `adelay` when muxing.

## What I could not verify

- **I can't listen to audio.** I didn't hear the opening animation. What I checked is that the captured track has sound at exactly the moments the app plays its intro effects (above). I also logged every sound source the app started during a test session, and it matched. **Play the opening 7 seconds yourself before using the video** to confirm it sounds right.
- **Recorded from a local production build, not the live site.** This build includes one small change made while recording: the "Reviewed ✓" stamp now lands beside the score instead of at the top of the test panel, where it was off screen when the checks finished. All 29 browser tests pass with it, but **it isn't deployed yet**, so the live site still shows the old stamp position until it's deployed.
- The cursor dot and click ripple are drawn by the recording script, since automated browsers don't show a cursor. The Crickey, Claude Code and closing cards are also overlays from the script. Their wording comes from your own description of how you used Crickey, the real git history and the real test counts.

## Files

- `recordings/codeaudit-lab-demo-with-audio.mp4`: the demo (gitignored, 39 MB)
- `recordings/demo-playwright-script.ts`: the recorder (`--dry` for a test run, `--local` to record the local build)
- `recordings/demo-storyboard.md`: the timed storyboard and narration script
- `recordings/demo-beats.json`: the raw beat timestamps
- `recordings/raw/`: captured frames and audio (gitignored; can be deleted)
