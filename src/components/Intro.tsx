import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as sfx from "../lib/sfx";

// Ported from videos/codeaudit-intro/index.html (the HyperFrames composition).
// The sheet keeps the composition's 1536×690 design coordinates and is scaled to fit,
// so the pen marks stay aligned with the code at every viewport size.
const SHEET_W = 1536;
const SHEET_H = 690;
// On narrow screens the camera crops to lines 31–32 (from their indent) and the capacity note.
const CROP = { x: 180, y: 523, w: 835, h: 120 };

const ROWS: { ln: string; src: React.ReactNode; gap?: boolean }[] = [
  { ln: "1", src: <><b>def</b> allocate_event_spots(capacity, requests):</> },
  { ln: "", src: "    ⋮", gap: true },
  { ln: "13", src: "    seen_students = []" },
  { ln: "15", src: <>{"    "}<b>for</b> entry <b>in</b> requests:</> },
  { ln: "18", src: <>{"        "}<b>if</b> student_id <b>not in</b> seen_students:</> },
  { ln: "19", src: "            seen_students.append(student_id)" },
  { ln: "20", src: "            unique_requests.append((student_id, timestamp))" },
  { ln: "23", src: <>{"    ordered_requests = sorted(unique_requests, key="}<b>lambda</b> item: item[1])</> },
  { ln: "", src: "    ⋮", gap: true },
  { ln: "31", src: "    confirmed = ordered_ids[:capacity]" },
  { ln: "32", src: "    waitlist = ordered_ids[capacity:]" },
];
const ROW_LENGTHS = [45, 5, 22, 26, 43, 44, 59, 72, 5, 38, 37];

function measure() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const compact = vw < 720;
  const s = compact
    ? (vw - 32) / CROP.w
    : Math.min(1, (vw - 64) / SHEET_W, (vh - 160) / SHEET_H);
  return { compact, s };
}

export function Intro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [{ compact, s }, setFit] = useState(measure);
  const doneRef = useRef(false);

  const [soundOn, setSoundOn] = useState(sfx.soundPref);
  const [audioState, setAudioState] = useState<AudioContextState | "none">("none");

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }

  // Browsers keep audio suspended until the visitor interacts; the replay button counts, a cold page load does not.
  useLayoutEffect(() => {
    const c = sfx.getContext();
    if (!c) return;
    setAudioState(c.state);
    const onChange = () => setAudioState(c.state);
    c.addEventListener("statechange", onChange);
    if (sfx.soundPref() && c.state === "suspended") c.resume().catch(() => {});
    return () => c.removeEventListener("statechange", onChange);
  }, []);

  function unlockAudio() {
    const c = sfx.getContext();
    if (!c || c.state === "running") return;
    c.resume().then(() => sfx.play((ac, out, t) => sfx.scratch(ac, out, t, 0.25))).catch(() => {});
  }

  // Any click in the intro counts as the interaction browsers require before they allow audio.
  function toggleSound() {
    const c = sfx.getContext();
    if (soundOn && c && c.state !== "running") {
      unlockAudio(); // "Tap for sound": turn it on, don't switch it off
      return;
    }
    const next = !soundOn;
    setSoundOn(next);
    sfx.setSoundPref(next);
    if (next) unlockAudio();
  }

  const soundLabel = !soundOn
    ? "Sound off"
    : audioState === "none"
      ? "Sound unavailable"
      : audioState === "running"
        ? "Sound on"
        : "Tap for sound";

  useLayoutEffect(() => {
    const onResize = () => setFit(measure());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ onComplete: finish });
      const blurIn = { opacity: 1, filter: "blur(0px)", ease: "power4.out" };

      tl.fromTo(".intro-sheet", { opacity: 0, filter: "blur(8px)" }, { ...blurIn, duration: 0.4, ease: "expo.out" }, 0.1);
      tl.fromTo(".intro-kick", { opacity: 0, filter: "blur(6px)" }, { ...blurIn, duration: 0.13, stagger: 0.067 }, 0.3);
      // Compact mode only shows rows 9–10, so they type first instead of waiting off-camera.
      ROW_LENGTHS.forEach((len, i) => {
        const at = compact ? 0.55 + Math.max(0, i - 9) * 0.1 : 0.55 + i * 0.1;
        if (!compact || i >= 9) tl.call(() => sfx.play((c, out, t) => sfx.typeRow(c, out, t, len)), [], at);
        tl.fromTo(`.intro-row-${i} .ln`, { opacity: 0 }, { opacity: 0.7, duration: 0.15, ease: "none" }, at);
        tl.fromTo(
          `.intro-row-${i} .src`,
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 0.05 + len * 0.004, ease: "none" },
          at,
        );
      });

      // Each visual beat also schedules its sound; sfx.play is a no-op while audio is off or blocked.
      const draw = (sel: string, at: number, dur: number) => {
        tl.call(() => sfx.play((c, out, t) => sfx.scratch(c, out, t, dur)), [], at);
        return tl.fromTo(sel, { strokeDashoffset: 110 }, { strokeDashoffset: 0, duration: dur, ease: "power2.inOut" }, at);
      };
      const write = (sel: string, at: number, dur: number) => {
        tl.call(() => sfx.play((c, out, t) => sfx.scratch(c, out, t, dur, 3400)), [], at);
        return tl.fromTo(sel, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: dur, ease: "power1.inOut" }, at);
      };

      let exitAt = 3.0;
      if (compact) {
        draw("#intro-mark-a", 1.0, 0.5);
        write("#intro-note-a", 1.35, 0.35);
      } else {
        draw("#intro-mark-a", 1.9, 0.5);
        write("#intro-note-a", 2.25, 0.35);
        draw("#intro-mark-c", 2.45, 0.4);
        write("#intro-note-c", 2.75, 0.3);
        draw("#intro-mark-b1", 2.95, 0.4);
        draw("#intro-mark-b2", 3.1, 0.25);
        write("#intro-note-b", 3.2, 0.35);
        exitAt = 4.7;
      }
      tl.call(() => sfx.play(sfx.whoosh), [], exitAt);
      tl.to([".intro-sheet", ".intro-compact-label"], { opacity: 0, filter: "blur(8px)", duration: 0.22, ease: "power3.in" }, exitAt);
      tl.call(() => sfx.play(sfx.chime), [], exitAt + 0.22);
    }, rootRef);
    return () => ctx.revert();
    // The timeline is built once per layout mode; resizing only rescales the stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  const stageW = (compact ? CROP.w : SHEET_W) * s;
  const stageH = (compact ? CROP.h : SHEET_H) * s;
  const sheetTransform = compact
    ? `translate(${-CROP.x * s}px, ${-CROP.y * s}px) scale(${s})`
    : `scale(${s})`;

  return (
    <div ref={rootRef} className="intro" onPointerDown={(e) => soundOn && !(e.target as Element).closest(".intro-btn") && unlockAudio()}>
      <div className="intro-controls">
        <button type="button" className="intro-btn" onClick={toggleSound} aria-pressed={soundOn}>
          <span aria-hidden="true">{soundOn ? "♪" : "×"}</span> {soundLabel}
        </button>
        <button type="button" className="intro-btn" onClick={finish}>
          Skip intro →
        </button>
      </div>

      {compact && <p className="intro-compact-label">✱ AI draft · allocate_event_spots.py</p>}

      <div
        className="intro-stage"
        style={{ width: stageW, height: stageH }}
        role="img"
        aria-label="Intro animation: an AI-drafted Python function is marked up with a red pen at three suspicious lines."
      >
        <div className="intro-sheet" style={{ transform: sheetTransform }}>
          <div className="intro-sheet-head">
            <span>
              <span className="intro-kick">✱ AI draft</span> <span className="intro-kick">· unreviewed</span>
            </span>
            <span className="intro-kick">allocate_event_spots.py</span>
          </div>

          <div className="intro-code">
            {ROWS.map((row, i) => (
              <div key={i} className={`intro-row intro-row-${i}${row.gap ? " gap" : ""}`}>
                <span className="ln">{row.ln}</span>
                <span className="src">{row.src}</span>
              </div>
            ))}
          </div>

          <svg className="intro-pen" viewBox={`0 0 ${SHEET_W} ${SHEET_H}`}>
            <path id="intro-mark-a" pathLength={100} strokeDasharray="100 120" strokeDashoffset={110}
              d="M 596 552 C 608 530, 750 527, 776 548 C 798 568, 764 591, 690 592 C 620 593, 580 581, 584 560 C 587 543, 614 534, 648 532" />
            <path id="intro-mark-c" pathLength={100} strokeDasharray="100 120" strokeDashoffset={110}
              d={"M 496 340 q 7 -5 14 0" + " t 14 0".repeat(23)} />
            <path id="intro-mark-b1" pathLength={100} strokeDasharray="100 120" strokeDashoffset={110}
              d="M 1150 198 C 1168 198, 1172 204, 1172 220 L 1172 304 C 1172 314, 1178 318, 1188 319 C 1178 320, 1172 324, 1172 334 L 1172 418 C 1172 434, 1168 440, 1150 440" />
            <path id="intro-mark-b2" pathLength={100} strokeDasharray="100 120" strokeDashoffset={110}
              d="M 512 486 C 545 490, 585 482, 614 487" />
          </svg>

          <div className="intro-note" id="intro-note-a" style={{ left: 796, top: 545 }}>capacity = −1 ?</div>
          <div className="intro-note" id="intro-note-c" style={{ left: 866, top: 300 }}>O(n²) lookups</div>
          <div className="intro-note" id="intro-note-b" style={{ left: 1204, top: 282 }}>
            dedupes
            <br />
            before sort?
          </div>
        </div>
      </div>
    </div>
  );
}
