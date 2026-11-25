/** Length of the Code Audit timer. Change this one number to adjust the lab's pacing. */
export const AUDIT_TIMER_MINUTES = 30;

export const AUDIT_TIMER_MS = AUDIT_TIMER_MINUTES * 60_000;

/** Milliseconds left, never negative. `startMs` is the epoch time the countdown began. */
export function remainingMs(startMs: number, nowMs: number, durationMs: number = AUDIT_TIMER_MS): number {
  return Math.max(0, startMs + durationMs - nowMs);
}

/** Formats milliseconds as mm:ss. Rounds up, so the clock reads 00:01 until time is actually up. */
export function formatRemaining(ms: number): string {
  const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalSeconds = Math.ceil(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
