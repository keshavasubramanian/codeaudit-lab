// Builds the final pitch video: selfie hook → screen demo with zooms, section chips, callouts,
// the voice clips laid over their sections, and the app's own sounds ducked under the voice.
//
// Run from the repo root:  node recordings/pitch-edit/render-pitch.ts [--frames-only | --audio-only]
// Inputs: recordings/codeaudit-lab-demo-with-audio.mp4 (as JPEG frames in WORK/demo), the selfie
// (tone-mapped to SDR, frames in WORK/hook2, audio from INPUT_DIR), the Crickey screen recording
// (frames in WORK/phone) and the nine voice clips in INPUT_DIR/1.m4a … 9.m4a.

import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Working folder for extracted frames and intermediate audio (large; gitignored).
const WORK = process.env.WORK ?? "recordings/pitch-edit/work";
// Folder holding the voice clips 1.m4a … 9.m4a and the selfie IMG_1497.mov (not in the repo).
const DL = process.env.INPUT_DIR ?? "recordings/pitch-edit/input";
const DEMO_MP4 = "recordings/codeaudit-lab-demo-with-audio.mp4";
const HOOK_MOV = join(DL, "IMG_1497.mov");
const OUT_MP4 = "recordings/codeaudit-lab-pitch-final.mp4";
const FPS = 30;
const DEMO_FRAMES = 4630;
const HOOK_FRAMES = 209;
const PHONE_FRAMES = 381; // the Crickey screen recording, 30 fps
const PHONE_RATE = 0.65; // played slower so the chat is easier to follow
const PHONE_DELAY = 1.0; // seconds into section 7 before it starts

// ---- Timeline ----
const HOOK_LEN = 6.9; // the selfie's speech ends at 6.76 s
const XFADE = 0.45;

// Demo windows (seconds in the demo video) and the measured speech in each voice clip (from silencedetect).
const SECTIONS = [
  { n: 1, label: "The problem",              a: 0.4,   b: 26.2,  vin: 0.20, vout: 23.94 },
  { n: 2, label: "Audit the AI's code",      a: 26.2,  b: 50.0,  vin: 0.47, vout: 19.66 },
  { n: 3, label: "Predict first",            a: 50.0,  b: 62.3,  vin: 0.31, vout: 9.37 },
  { n: 4, label: "The reveal",               a: 62.3,  b: 74.7,  vin: 0.00, vout: 13.55 },
  { n: 5, label: "Real tests, in your browser", a: 74.7, b: 86.6, vin: 0.52, vout: 11.24 },
  { n: 6, label: "Fix it yourself",          a: 86.6,  b: 99.2,  vin: 0.16, vout: 13.55 },
  { n: 7, label: "Thinking partner: Crickey", a: 99.2, b: 122.9, vin: 0.20, vout: 28.49 },
  { n: 8, label: "Built with Claude Code",   a: 122.9, b: 143.2, vin: 0.26, vout: 21.64 },
  { n: 9, label: "What's next",              a: 143.2, b: 154.3, vin: 0.14, vout: 14.01 },
];
const VOICE_LEAD = 0.15; // voice starts this long after its section starts
const VOICE_TAIL = 0.35; // breathing room after the last word before the next section

type Sec = (typeof SECTIONS)[number] & { start: number; end: number; win: number; dur: number };
const secs: Sec[] = [];
{
  let t = HOOK_LEN - XFADE;
  for (const s of SECTIONS) {
    const win = s.b - s.a;
    const speech = s.vout - s.vin;
    let dur = Math.max(win, VOICE_LEAD + speech + VOICE_TAIL);
    if (s.n === 9) dur += 1.0; // hold the closing card a beat
    secs.push({ ...s, start: t, end: t + dur, win, dur });
    t += dur;
  }
}
const TOTAL = secs[secs.length - 1].end;
/** Demo source time → output time, within section n. */
const at = (n: number, src: number) => { const s = secs[n - 1]; return s.start + (src - s.a); };
const secEnd = (n: number) => secs[n - 1].end;
const secStart = (n: number) => secs[n - 1].start;

// ---- Zoom keyframes (output time; cx/cy in 1920×1080 demo pixels) ----
const ID = { s: 1, cx: 960, cy: 540 };
const keys: { t: number; s: number; cx: number; cy: number }[] = [{ t: 0, ...ID }];
function zoom(t0: number, t1: number, s: number, cx: number, cy: number, inDur = 0.7, outDur = 0.6) {
  keys.push({ t: t0, ...ID }, { t: t0 + inDur, s, cx, cy }, { t: t1 - outDur, s, cx, cy }, { t: t1, ...ID });
}
// 1. Welcome: slow push on the title while you describe the problem
keys.push({ t: at(1, 5.3), ...ID }, { t: at(1, 12.9), s: 1.12, cx: 960, cy: 430 }, { t: at(1, 13.7), ...ID });
// 2. Flagging lines 18 and 31, then the note being typed
zoom(at(2, 36.6), at(2, 43.6), 1.7, 600, 700);
zoom(at(2, 44.0), at(2, 49.2), 2.0, 1390, 390);
// 3. The predict checkboxes
zoom(at(3, 52.4), at(3, 61.9), 1.35, 950, 560);
// 4. The graded answer cards (held through any freeze at the end of the section)
zoom(at(4, 63.3), secEnd(4) - 0.05, 1.45, 1100, 430);
// 5. "5 of 8 checks pass"
zoom(at(5, 80.4), secEnd(5) - 0.1, 1.45, 720, 420);
// 6. Checks ticking in → glide to the stamp and "8 of 8"
keys.push({ t: at(6, 90.6), ...ID }, { t: at(6, 91.2), s: 1.4, cx: 900, cy: 600 }, { t: at(6, 92.25), s: 1.4, cx: 900, cy: 600 },
  { t: at(6, 92.8), s: 1.35, cx: 1000, cy: 560 }, { t: secEnd(6) - 0.5, s: 1.35, cx: 1000, cy: 560 }, { t: secEnd(6) - 0.05, ...ID });
// 7–9. Gentle push on the cards
for (const n of [7, 8, 9]) keys.push({ t: secStart(n) + 0.6, ...ID }, { t: secEnd(n) - 0.6, s: 1.05, cx: 960, cy: 520 }, { t: secEnd(n) - 0.05, ...ID });
keys.sort((a, b) => a.t - b.t);

// ---- Callouts (bottom centre) and badges (top right) ----
const callouts = [
  { a: at(1, 6.0), b: at(1, 12.6), html: `😬 AI code often ships <span class="em">without a real review</span>` },
  { a: at(1, 15.0), b: at(1, 23.5), html: `🎯 A 30-minute workout for <span class="em">reviewing AI code</span>` },
  { a: at(2, 37.0), b: at(2, 43.2), html: `🖊️ Flag the lines that look wrong` },
  { a: at(2, 44.4), b: at(2, 49.4), html: `✍️ Explain why, in your own words` },
  { a: at(3, 51.0), b: at(3, 61.8), html: `🤔 Predict which tests fail — <span class="em">before the reveal</span>` },
  { a: at(4, 63.6), b: secEnd(4) - 0.2, html: `📄 Each bug: why it matters + the fix` },
  { a: at(5, 80.6), b: secEnd(5) - 0.2, html: `🐍 8 real Python tests · <span class="em">run in your browser</span>` },
  { a: at(6, 88.0), b: at(6, 92.0), html: `🔒 Nothing uploaded · no login` },
  { a: at(6, 92.4), b: at(6, 95.6), html: `✅ 8 / 8 — <span class="em">fixed it yourself</span>` },
  { a: at(6, 95.8), b: secEnd(6) - 0.15, html: `👥 Tested by 2 CS students · <span class="em">changes shipped the same day</span>` },
  { a: at(9, 145.0), b: secEnd(9) - 0.2, html: `🔗 Try it: <span class="em">codeaudit-lab.vercel.app</span>` },
];
const badges = [
  { a: at(8, 123.5), b: secEnd(8) - 0.2, text: "🛠️ Claude Code" },
  { a: at(9, 143.8), b: at(9, 149.0), text: "🚀 What's next" },
];
const flashes = [at(6, 92.25)];

// Section 7: a full panel (story points + phone). Points appear when they did in the demo card.
const agent7 = { start: secStart(7), end: secEnd(7), points: [99.2, 103.7, 108.2, 112.7].map((x) => at(7, x) + 0.3) };
function phoneFrameAt(t: number): number | null {
  if (t < agent7.start || t > agent7.end) return null;
  const rel = Math.max(0, t - agent7.start - PHONE_DELAY);
  return Math.min(PHONE_FRAMES, Math.floor(rel * PHONE_RATE * FPS) + 1);
}

const timeline = {
  total: TOTAL, hookEnd: HOOK_LEN, hookFadeStart: HOOK_LEN - XFADE,
  sections: secs.map((s) => ({ n: s.n, label: s.label, start: s.start, end: s.end })),
  zoomKeys: keys, callouts, badges, flashes, agent7,
};

function demoFrameAt(t: number): number {
  if (t < secs[0].start) return Math.round(secs[0].a * FPS) + 1;
  const s = secs.find((x) => t >= x.start && t < x.end) ?? secs[secs.length - 1];
  const rel = t - s.start;
  const src = rel < s.win ? s.a + rel : s.b - 1 / FPS;
  return Math.min(DEMO_FRAMES, Math.max(1, Math.round(src * FPS) + 1));
}

async function renderFrames(sample?: number[]) {
  const outDir = join(WORK, sample ? "sample" : "out");
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(resolve("recordings/pitch-edit/stage.html")).href);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((tl) => (window as unknown as { init: (t: unknown) => void }).init(tl), timeline);
  const n = sample ? sample.length : Math.ceil(TOTAL * FPS);
  const t0 = Date.now();
  for (let j = 0; j < n; j++) {
    const i = sample ? Math.round(sample[j] * FPS) : j;
    const t = i / FPS;
    const d = pathToFileURL(join(WORK, "demo", `d${String(demoFrameAt(t)).padStart(5, "0")}.jpg`)).href;
    const h = t < HOOK_LEN ? pathToFileURL(join(WORK, "hook2", `h${String(Math.min(HOOK_FRAMES, i + 1)).padStart(4, "0")}.jpg`)).href : null;
    const pf = phoneFrameAt(t);
    const ph = pf ? pathToFileURL(join(WORK, "phone", `p${String(pf).padStart(4, "0")}.jpg`)).href : null;
    await page.evaluate(([tt, dd, hh, pp]) => (window as unknown as { render: (a: number, b: string, c: string | null, d: string | null) => Promise<void> }).render(tt as number, dd as string, hh as string | null, pp as string | null), [t, d, h, ph] as const);
    await page.screenshot({ path: join(outDir, sample ? `s${sample[j].toFixed(1)}.jpg` : `o${String(i + 1).padStart(5, "0")}.jpg`), type: "jpeg", quality: 93 });
    if (!sample && i % 300 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  await browser.close();
  console.log(`rendered ${n} frames`);
}

function buildAudio() {
  // Voice clips: trim to speech, normalise to −16 LUFS, place at section start + lead.
  const inputs: string[] = ["-i", HOOK_MOV, "-i", DEMO_MP4];
  const parts: string[] = [];
  const voiceLabels: string[] = [];
  SECTIONS.forEach((s, i) => {
    inputs.push("-i", join(DL, `${s.n}.m4a`));
    const idx = i + 2;
    const startMs = Math.round((secs[i].start + VOICE_LEAD) * 1000);
    parts.push(`[${idx}:a]atrim=${Math.max(0, s.vin - 0.08)}:${s.vout},asetpts=PTS-STARTPTS,afade=t=in:d=0.05,afade=t=out:st=${(s.vout - Math.max(0, s.vin - 0.08) - 0.12).toFixed(3)}:d=0.12,` +
      `aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=9,aresample=48000,adelay=${startMs}|${startMs}[v${s.n}]`);
    voiceLabels.push(`[v${s.n}]`);
  });
  // Hook audio
  parts.push(`[0:a]atrim=0:${HOOK_LEN},asetpts=PTS-STARTPTS,afade=t=out:st=${HOOK_LEN - 0.25}:d=0.25,aformat=sample_rates=48000:channel_layouts=stereo,loudnorm=I=-16:TP=-2:LRA=9,aresample=48000[hk]`);
  // App sounds: each section's slice of the demo audio, placed at its section start.
  const appLabels: string[] = [];
  secs.forEach((s) => {
    const ms = Math.round(s.start * 1000);
    parts.push(`[1:a]atrim=${s.a}:${s.b},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms}[app${s.n}]`);
    appLabels.push(`[app${s.n}]`);
  });
  parts.push(`${voiceLabels.join("")}[hk]amix=inputs=${voiceLabels.length + 1}:normalize=0:duration=longest,apad=whole_dur=${TOTAL.toFixed(3)}[voice]`);
  parts.push(`${appLabels.join("")}amix=inputs=${appLabels.length}:normalize=0:duration=longest,volume=1.5,apad=whole_dur=${TOTAL.toFixed(3)}[app]`);
  // Pass 1: the voice track and the app-sound track, each to its own file at the full length.
  // (Doing the ducking in this same graph dropped the first seconds of the mix, so it is a second pass.)
  const voiceWav = join(WORK, "voice.wav");
  const appWav = join(WORK, "app.wav");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", parts.join(";"),
    "-map", "[voice]", "-ar", "48000", voiceWav, "-map", "[app]", "-ar", "48000", appWav]);
  // Pass 2: duck the app sounds while the voice is speaking, then mix and limit.
  const audioOut = join(WORK, "mix.wav");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", voiceWav, "-i", appWav, "-i", voiceWav, "-filter_complex",
    `[1:a][2:a]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=350:makeup=1[appd];` +
    `[0:a][appd]amix=inputs=2:normalize=0:duration=longest,atrim=0:${TOTAL.toFixed(3)},alimiter=limit=0.84:level=disabled[mix]`,
    "-map", "[mix]", "-ar", "48000", audioOut]);
  console.log("audio mixed");
  return audioOut;
}

function encode(audio: string) {
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-framerate", String(FPS), "-i", join(WORK, "out", "o%05d.jpg"), "-i", audio,
    "-map", "0:v", "-map", "1:a", "-shortest",
    "-vf", "scale=1920:1080:out_range=tv,format=yuv420p", "-color_range", "tv",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart",
    OUT_MP4,
  ]);
  console.log(`wrote ${OUT_MP4}`);
}

console.log(`total ${TOTAL.toFixed(2)} s`);
console.table(secs.map((s) => ({ n: s.n, start: s.start.toFixed(2), end: s.end.toFixed(2), window: s.win.toFixed(2), dur: s.dur.toFixed(2), freeze: (s.dur - s.win).toFixed(2) })));
writeFileSync(join(WORK, "timeline.json"), JSON.stringify(timeline, null, 2));
const mode = process.argv[2];
if (mode === "--plan") process.exit(0);
if (mode === "--sample") { await renderFrames(process.argv[3].split(",").map(Number)); process.exit(0); }
if (mode !== "--audio-only") await renderFrames();
const audio = mode === "--frames-only" ? null : buildAudio();
if (audio && existsSync(join(WORK, "out", "o00001.jpg"))) encode(audio);
