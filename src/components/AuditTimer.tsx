import { useEffect, useRef, useState } from "react";
import { formatRemaining, remainingMs } from "../lib/auditTimer";

const HIDDEN_KEY = "codeaudit-lab-timer-hidden";

/** Screen-reader announcements, checked from the largest to the smallest threshold. */
const MILESTONES: { ms: number; text: string }[] = [
  { ms: 10 * 60_000, text: "10 minutes left." },
  { ms: 5 * 60_000, text: "5 minutes left." },
  { ms: 60_000, text: "1 minute left." },
  { ms: 0, text: "Time's up. Finish your current thought and continue when ready." },
];

function readHidden(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

function writeHidden(hidden: boolean): void {
  try {
    window.localStorage.setItem(HIDDEN_KEY, hidden ? "1" : "0");
  } catch {
    // Storage unavailable: the preference just lasts for this page view.
  }
}

interface AuditTimerProps {
  /** ISO time the student clicked Start; null falls back to when this page was shown. */
  startedAt: string | null;
}

export function AuditTimer({ startedAt }: AuditTimerProps) {
  const [fallbackStartMs] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [hidden, setHidden] = useState(readHidden);
  const [announcement, setAnnouncement] = useState("");
  const announcedRef = useRef<Set<number> | null>(null);

  const parsed = startedAt ? Date.parse(startedAt) : NaN;
  const startMs = Number.isFinite(parsed) ? parsed : fallbackStartMs;
  const left = remainingMs(startMs, now);
  const isLow = left > 0 && left < 5 * 60_000;
  const isUp = left === 0;

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Announce each milestone once. Milestones already passed when the page opens (e.g. after a
  // refresh) are marked as seen without being announced.
  useEffect(() => {
    const isFirstRun = announcedRef.current === null;
    const announced = announcedRef.current ?? new Set<number>();
    announcedRef.current = announced;

    let next: string | null = null;
    for (const milestone of MILESTONES) {
      if (left <= milestone.ms && !announced.has(milestone.ms)) {
        announced.add(milestone.ms);
        next = milestone.text;
      }
    }
    if (next && !isFirstRun) setAnnouncement(next);
  }, [left]);

  function toggleHidden() {
    const nextHidden = !hidden;
    setHidden(nextHidden);
    writeHidden(nextHidden);
  }

  let note: string | null = null;
  if (isUp) note = "Time's up — finish your current thought and continue when ready.";
  else if (isLow) note = "Under 5 minutes left — wrap up your notes.";

  return (
    <div className={`audit-timer${isLow ? " is-low" : ""}${isUp ? " is-up" : ""}`}>
      {!hidden && (
        <div
          // In the last 5 minutes the pill re-mounts once a minute, which replays its one-shot pulse.
          key={isLow ? `min-${Math.ceil(left / 60_000)}` : isUp ? "up" : "pill"}
          className="audit-timer-pill"
          role="timer"
          aria-live="off"
          aria-label="Time remaining"
        >
          <span className="audit-timer-clock">{formatRemaining(left)}</span>
          {note && <span className="audit-timer-note">{note}</span>}
        </div>
      )}
      <button type="button" className="btn btn--text audit-timer-toggle" onClick={toggleHidden}>
        {hidden ? "Show timer" : "Hide timer"}
      </button>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
