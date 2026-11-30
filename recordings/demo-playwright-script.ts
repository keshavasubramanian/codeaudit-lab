// CodeAudit Lab demo recorder: drives the live app with Playwright, records the screen, and captures
// the app's own Web Audio output (the exact signal the page sends to the speakers), then muxes both.
//
// Run from the repo root:  node recordings/demo-playwright-script.ts [--dry]
// Needs: Google Chrome, ffmpeg. Output goes to ./recordings/.
//
// How video is captured: Chrome's screencast (via Playwright's CDP session) delivers a JPEG for every
// repaint with its wall-clock timestamp; ffmpeg turns those into a constant 30 fps H.264 stream.
// How audio is captured: Playwright's video has no audio track. An init script wraps
// AudioNode.connect so that anything the app connects to the speakers (AudioContext.destination)
// is ALSO connected to a MediaStreamDestination, which a MediaRecorder records. Nothing is
// generated or substituted: it is the app's real sound, tapped at the same point it leaves the page.

import { chromium, type Page } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const DRY = process.argv.includes("--dry");
// --local records the production build served by `vite preview` (use it when dist/ has changes not yet deployed).
const LOCAL = process.argv.includes("--local");
const URL = process.env.DEMO_URL ?? (LOCAL ? "http://localhost:4174/" : "https://codeaudit-lab.vercel.app/");
const OUT = "recordings";
const RAW = join(OUT, "raw");
const FINAL = join(OUT, DRY ? "dry-run.mp4" : "codeaudit-lab-demo-with-audio.mp4");
const FIXED_CODE = readFileSync("python/fixed.py", "utf8");

// 1536×864 CSS px at device scale 1.25 = 1920×1080 device pixels: crisp, and text 25% larger.
const VIEW = { width: 1536, height: 864 };

const AUDIO_TAP = `
(() => {
  const chunks = [];
  window.__demoAudio = { chunks, startedAt: null, recorder: null };
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...rest) {
    const result = origConnect.call(this, target, ...rest);
    if (target instanceof AudioDestinationNode) {
      const ctx = target.context;
      if (!ctx.__demoTap) {
        ctx.__demoTap = ctx.createMediaStreamDestination();
        const rec = new MediaRecorder(ctx.__demoTap.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 192000 });
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        rec.onstart = () => { window.__demoAudio.startedAt = Date.now(); };
        rec.start(250);
        window.__demoAudio.recorder = rec;
      }
      origConnect.call(this, ctx.__demoTap);
    }
    return result;
  };
})();
`;

// A visible cursor (Playwright videos don't show the real one), with a ripple on click.
const CURSOR = `
window.addEventListener("DOMContentLoaded", () => {
  const dot = document.createElement("div");
  dot.id = "demo-cursor";
  dot.style.cssText = "position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;" +
    "background:rgba(184,50,39,.85);border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);z-index:2147483647;" +
    "pointer-events:none;transition:transform .12s ease;transform:translate(-100px,-100px)";
  document.body.appendChild(dot);
  let x = -100, y = -100;
  window.addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; dot.style.transform = "translate(" + x + "px," + y + "px)"; }, true);
  window.addEventListener("mousedown", () => {
    dot.style.transform = "translate(" + x + "px," + y + "px) scale(.7)";
    const r = document.createElement("div");
    r.style.cssText = "position:fixed;left:" + x + "px;top:" + y + "px;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;" +
      "border:2px solid rgba(184,50,39,.7);z-index:2147483646;pointer-events:none;transition:transform .45s ease-out,opacity .45s ease-out";
    document.body.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = "scale(1.8)"; r.style.opacity = "0"; });
    setTimeout(() => r.remove(), 500);
  }, true);
  window.addEventListener("mouseup", () => { dot.style.transform = "translate(" + x + "px," + y + "px)"; }, true);
});
`;

const beats: { id: string; at: number; note: string }[] = [];
let videoStart = 0;
const now = () => (Date.now() - videoStart) / 1000;
const beat = (id: string, note: string) => {
  beats.push({ id, at: Number(now().toFixed(2)), note });
  console.log(`${now().toFixed(1).padStart(6)}s  ${id}  ${note}`);
};
const hold = (page: Page, s: number) => page.waitForTimeout(s * 1000);

let mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
async function moveTo(page: Page, x: number, y: number, steps = 30) {
  await page.mouse.move(x, y, { steps });
  mouse = { x, y };
}
async function clickOn(page: Page, locator: ReturnType<Page["locator"]>, pause = 0.25) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box for click target");
  await moveTo(page, box.x + box.width / 2, box.y + box.height / 2);
  await hold(page, pause);
  await page.mouse.down();
  await page.mouse.up();
}
/** Smooth scroll so the element's top sits `offset` px below the viewport top, over `seconds`. */
async function scrollToEl(page: Page, selector: string, seconds = 1.2, offset = 90) {
  await page.evaluate(
    ([sel, ms, off]) =>
      new Promise<void>((done) => {
        const el = document.querySelector(sel as string);
        if (!el) return done();
        const from = window.scrollY;
        const to = Math.max(0, from + el.getBoundingClientRect().top - (off as number));
        const t0 = performance.now();
        const step = (t: number) => {
          const k = Math.min(1, (t - t0) / (ms as number));
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          window.scrollTo(0, from + (to - from) * e);
          if (k < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      }),
    [selector, seconds * 1000, offset],
  );
}

/** A full-screen card for the agent and closing segments, styled like the app's paper sheets. */
async function showCard(page: Page, html: string) {
  await page.evaluate((inner) => {
    document.getElementById("demo-card")?.remove();
    const wrap = document.createElement("div");
    wrap.id = "demo-card";
    wrap.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:40px;" +
      "background:rgba(239,232,218,.97);opacity:0;transition:opacity .5s ease;font-family:Inter,system-ui,sans-serif;color:#1b1a17";
    wrap.innerHTML = inner;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => { wrap.style.opacity = "1"; });
  }, html);
  await hold(page, 0.6);
}
async function revealCardItems(page: Page, gap: number) {
  const n = await page.locator("#demo-card [data-step]").count();
  for (let i = 0; i < n; i++) {
    await page.evaluate((k) => {
      const el = document.querySelectorAll<HTMLElement>("#demo-card [data-step]")[k];
      el.style.opacity = "1";
      el.style.transform = "none";
    }, i);
    await hold(page, gap);
  }
}
const STEP = "style=\"opacity:0;transform:translateY(10px);transition:opacity .45s ease,transform .45s ease\"";
const SHEET = "background:#fbf8f1;border:1px solid rgba(27,26,23,.12);border-radius:14px;box-shadow:0 4px 16px rgba(27,26,23,.06);padding:30px 34px";
const KICK = "font:400 13px/1.2 'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:#6b655a;margin:0 0 14px";
const H = "font:400 34px/1.15 'EB Garamond',Georgia,serif;margin:0 0 18px";
const LI = "margin:0 0 14px;font-size:19px;line-height:1.45";
const CALL = "color:#b83227;font-weight:700";

function gitLog(): string[] {
  return execFileSync("git", ["log", "--format=%h %s", "-n", "9"], { encoding: "utf8" }).trim().split("\n");
}

async function main() {
  mkdirSync(RAW, { recursive: true });
  const server = LOCAL ? spawn("npx", ["vite", "preview", "--port", "4174", "--strictPort"], { stdio: "ignore" }) : null;
  if (server) {
    for (let i = 0; i < 50; i++) {
      try { if ((await fetch(URL)).ok) break; } catch { /* not up yet */ }
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  const browser = await chromium.launch({
    channel: "chrome",
    // Lets the intro's AudioContext start without a click, exactly as it would after a visitor's first tap.
    // The scale-factor flag makes the screencast deliver real 1920×1080 device pixels (it otherwise sends CSS pixels).
    args: ["--autoplay-policy=no-user-gesture-required", "--force-device-scale-factor=1.25"],
  });
  const context = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 1.25,
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await context.addInitScript(AUDIO_TAP);
  await context.addInitScript(CURSOR);
  const page = await context.newPage();

  const FRAMES = join(RAW, "frames");
  rmSync(FRAMES, { recursive: true, force: true });
  mkdirSync(FRAMES, { recursive: true });
  const frames: { file: string; t: number }[] = [];
  const cdp = await context.newCDPSession(page);
  cdp.on("Page.screencastFrame", (f) => {
    const file = join(FRAMES, `f${String(frames.length).padStart(6, "0")}.jpg`);
    writeFileSync(file, Buffer.from(f.data, "base64"));
    frames.push({ file, t: (f.metadata.timestamp ?? Date.now() / 1000) * 1000 });
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  videoStart = Date.now();
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });

  // ---------- 1. Intro + Welcome: the problem ----------
  await page.goto(URL, { waitUntil: "domcontentloaded" });
  beat("intro", "Opening animation plays with its own sound (typing, pen scratches, whoosh, chime)");
  await page.getByRole("button", { name: "Start Code Audit" }).waitFor({ timeout: 20_000 });
  beat("welcome", "Welcome page appears");
  await hold(page, 6);
  await scrollToEl(page, ".scenario", 2.2, 100);
  beat("welcome-scroll", "Scroll to the scenario, the three challenges and the confidence question");
  await hold(page, 7);
  await scrollToEl(page, "h1", 1.6, 200);
  await hold(page, 3.5);
  await clickOn(page, page.getByRole("button", { name: "Start Code Audit" }));
  await page.getByRole("heading", { name: /Audit the AI/ }).waitFor();

  // ---------- 2. Audit ----------
  beat("audit", "Audit page: requirements, 30-minute timer, AI draft");
  await hold(page, 5.5);
  await scrollToEl(page, ".audit-grid", 1.8, 80);
  await hold(page, 3);
  beat("flag", "Flag line 18 then line 31: red-pen circle + scratch sound each");
  await clickOn(page, page.getByRole("button", { name: "Flag line 18" }), 0.4);
  await moveTo(page, mouse.x + 260, mouse.y + 40, 20); // move off so the pen circle is visible
  await hold(page, 2.2);
  await clickOn(page, page.getByRole("button", { name: "Flag line 31" }), 0.4);
  await moveTo(page, mouse.x + 260, mouse.y + 40, 20);
  await hold(page, 2.2);
  const note = page.getByPlaceholder("What looks wrong, and on which line?").first();
  await clickOn(page, note);
  beat("note", "Type a margin note");
  await page.keyboard.type("Line 31: capacity -1 slices from the end, so it confirms people.", { delay: 45 });
  await hold(page, 2);
  await clickOn(page, page.getByRole("button", { name: /Submit Findings/ }));
  await page.getByRole("heading", { name: /What the red pen found/ }).waitFor();

  // ---------- 3. Predict ----------
  beat("predict", "Predict card: answers stay hidden until the guess is locked in");
  await hold(page, 3.5);
  await scrollToEl(page, ".predict-card", 1.2, 80);
  await hold(page, 1.5);
  await clickOn(page, page.getByRole("checkbox", { name: "Capacity −1 confirms nobody" }));
  await hold(page, 1.2);
  await clickOn(page, page.getByRole("checkbox", { name: "Handles 6,000 unique students quickly" }));
  await hold(page, 2.2);
  await clickOn(page, page.getByRole("button", { name: /Lock in my guess/ }), 0.5);

  // ---------- 4. Reveal ----------
  beat("reveal", "Answer cards land one by one, numbers circled, margin notes write in");
  await scrollToEl(page, ".answers", 1.0, 80);
  await hold(page, 4.5);
  await scrollToEl(page, ".answer:nth-of-type(2), .answers .answer + .answer", 1.8, 80);
  await hold(page, 3.5);
  await scrollToEl(page, ".fixlab", 1.6, 70);

  // ---------- 5. First run: the untouched AI draft ----------
  // The draft runs automatically on lock-in, while the cards land; by now its results are in.
  await page.locator(".fixlab-score:not(.is-ticking)").waitFor({ timeout: 90_000 });
  beat("recap", "AI draft: 5 of 8 checks pass, prediction compared with the result");
  await hold(page, 4);
  await scrollToEl(page, ".fixlab-score", 1.4, 90);
  await hold(page, 5);

  // ---------- 6. Fix, run, watch the checks tick in, stamp ----------
  await scrollToEl(page, "[data-testid=fixlab-editor]", 1.4, 120);
  beat("fix", "Paste the corrected code and run the tests again");
  // Click inside the visible editor box (its content is taller than the box), then make sure CodeMirror has focus.
  await clickOn(page, page.locator("[data-testid=fixlab-editor]"));
  await page.locator("[data-testid=fixlab-editor] .cm-content").first().focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(FIXED_CODE);
  await hold(page, 2);
  await clickOn(page, page.getByRole("button", { name: "Run tests" }), 0.4);
  await scrollToEl(page, ".fixlab-results", 0.6, 300);
  beat("tests", "Real Python tests run in the browser; the 8 checks tick in one by one");
  await page.locator(".fixlab-score.is-all").waitFor({ timeout: 30_000 });
  beat("stamp", "8 of 8 checks pass; 'Reviewed ✓' stamp lands beside the score with a thud");
  await moveTo(page, VIEW.width - 120, VIEW.height - 120, 25);
  await hold(page, 6);

  // ---------- 7. Agents: Crickey, then Claude Code ----------
  await showCard(page, `
    <div style="max-width:1180px;width:100%">
      <p style="${KICK}">✱ How I got here · my thinking partner</p>
      <div style="${SHEET}">
        <h2 style="${H}">Crickey challenged the idea before anything was built.</h2>
        <p data-step ${STEP}><span style="${LI}">1 · Crickey compared five solution ideas and recommended a <b>mock technical interview</b>.</span></p>
        <p data-step ${STEP}><span style="${LI}">2 · I pushed back: would an interview help students <i>learn</i>?</span></p>
        <p data-step ${STEP}><span style="${LI}">3 · Crickey: interviews mostly assess what you already know.</span></p>
        <p data-step ${STEP}><span style="${LI}"><span style="${CALL}">My call →</span> a guided audit: find the bugs, explain why, reflect. Crickey then helped me shape the audience, the Python challenge and its three planted errors.</span></p>
      </div>
    </div>`);
  beat("agent-crickey", "Card: how Crickey shaped the idea, and where I made the call");
  await revealCardItems(page, 4.5);
  await hold(page, 5);

  const log = gitLog().map((l) => {
    const [hash, ...rest] = l.split(" ");
    return `<div style="display:flex;gap:16px;font:400 15px/1.9 'JetBrains Mono',monospace"><span style="color:#b83227">${hash}</span><span>${rest.join(" ").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span></div>`;
  }).join("");
  await showCard(page, `
    <div style="max-width:1180px;width:100%">
      <p style="${KICK}">✱ How I got here · building with Claude Code</p>
      <div style="display:grid;grid-template-columns:1.25fr 1fr;gap:24px">
        <div style="${SHEET}">
          <p style="${KICK}">Real commit history (latest 9)</p>
          ${log}
        </div>
        <div style="${SHEET}">
          <h2 style="${H};font-size:30px">I directed, Claude Code built and tested.</h2>
          <p data-step ${STEP}><span style="${LI}">Two testers asked for two changes. Claude suggested only the small one before the deadline.</span></p>
          <p data-step ${STEP}><span style="${LI}"><span style="${CALL}">My call →</span> build both, and deploy only if every test passes.</span></p>
          <p data-step ${STEP}><span style="${LI}">83 Python tests · 29 browser tests · shipped the same day.</span></p>
        </div>
      </div>
    </div>`);
  beat("agent-claude", "Card: real commit log + where I made the call with Claude Code");
  await revealCardItems(page, 4.2);
  await hold(page, 7);

  // ---------- 8. What's next ----------
  await showCard(page, `
    <div style="text-align:center;max-width:980px">
      <p style="${KICK}">✱ What's next</p>
      <h2 style="${H};font-size:52px">An instructor willing to run it with a class.</h2>
      <p style="font-size:22px;color:#6b655a;margin:0 0 28px">So I can measure whether students catch more bugs in AI-written code.</p>
      <p style="font:700 28px/1 'JetBrains Mono',monospace;color:#b83227">codeaudit-lab.vercel.app</p>
    </div>`);
  beat("next", "Closing card: what's next + link");
  await hold(page, 11);
  beat("end", "End");

  // ---------- Collect the audio and finish ----------
  const audio = await page.evaluate(async () => {
    const a = (window as unknown as { __demoAudio: { chunks: Blob[]; startedAt: number | null; recorder: MediaRecorder | null } }).__demoAudio;
    if (!a.recorder) return null;
    await new Promise<void>((r) => { a.recorder!.onstop = () => r(); a.recorder!.stop(); });
    const blob = new Blob(a.chunks, { type: "audio/webm" });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = "";
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { b64: btoa(bin), startedAt: a.startedAt };
  });
  const videoEnd = Date.now();
  await cdp.send("Page.stopScreencast").catch(() => {});
  await context.close();
  await browser.close();
  server?.kill();
  if (!audio?.startedAt) throw new Error("No app audio was captured (the page never connected to the speakers).");

  // Frame list for ffmpeg: each frame lasts until the next repaint; the first covers from videoStart.
  if (frames.length < 10) throw new Error(`Only ${frames.length} frames captured`);
  const lines: string[] = [];
  for (let i = 0; i < frames.length; i++) {
    const start = i === 0 ? videoStart : frames[i].t;
    const end = i + 1 < frames.length ? frames[i + 1].t : videoEnd;
    lines.push(`file '${frames[i].file.replace(RAW + "/", "")}'`, `duration ${Math.max(0.001, (end - start) / 1000).toFixed(4)}`);
  }
  lines.push(`file '${frames[frames.length - 1].file.replace(RAW + "/", "")}'`);
  const listPath = join(RAW, "frames.txt");
  writeFileSync(listPath, lines.join("\n"));
  console.log(`${frames.length} frames over ${((videoEnd - videoStart) / 1000).toFixed(1)} s`);

  const audioPath = join(RAW, "app-audio.webm");
  writeFileSync(audioPath, Buffer.from(audio.b64, "base64"));
  const offset = (audio.startedAt - videoStart) / 1000;
  console.log(`audio starts ${offset.toFixed(3)} s after the video`);

  // Video: 30 fps, H.264. Audio: delayed to its real start, levelled so peaks sit around -14 dBFS
  // (audible under narration, not overpowering), AAC 192k. Trimmed to the video's length.
  const delayMs = Math.max(0, Math.round(offset * 1000));
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", listPath, "-i", audioPath,
    "-filter_complex", `[1:a]adelay=${delayMs}|${delayMs},volume=-3dB,alimiter=limit=0.2:level=disabled,apad[a]`,
    "-map", "0:v", "-map", "[a]", "-shortest",
    "-fps_mode", "cfr", "-r", "30", "-vf", "scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p", "-color_range", "tv",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
    "-movflags", "+faststart",
    FINAL,
  ]);
  writeFileSync(join(OUT, DRY ? "dry-run-beats.json" : "demo-beats.json"), JSON.stringify({ audioOffsetSec: offset, beats }, null, 2));
  if (DRY) rmSync(join(RAW, "app-audio.webm"), { force: true });
  console.log(`wrote ${FINAL}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
