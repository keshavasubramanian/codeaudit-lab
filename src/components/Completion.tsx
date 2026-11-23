import { useState } from "react";
import type { SessionState } from "../types";

function buildSummary(session: SessionState): string {
  const lines: string[] = [];
  lines.push("CodeAudit Lab — Feedback Summary");
  lines.push("(generated locally in your browser; not submitted anywhere)");
  lines.push("");
  lines.push("Findings logged:");
  session.issueEntries.forEach((entry, i) => {
    if (entry.problem || entry.explanation || entry.fix) {
      lines.push(`  Issue ${i + 1}:`);
      lines.push(`    Problem: ${entry.problem || "(none entered)"}`);
      lines.push(`    Explanation: ${entry.explanation || "(none entered)"}`);
      lines.push(`    Fix: ${entry.fix || "(none entered)"}`);
    }
  });
  lines.push("");
  lines.push("Reflection:");
  lines.push(`  Most surprising issue: ${session.reflection.surprise || "(no answer)"}`);
  lines.push(`  Next question to ask: ${session.reflection.nextQuestion || "(no answer)"}`);
  lines.push(`  Confusing parts: ${session.reflection.confusing || "(no answer)"}`);
  lines.push(`  Usefulness (1-5): ${session.reflection.usefulness ?? "(no answer)"}`);
  lines.push(`  Would use again: ${session.reflection.wouldUseAgain || "(no answer)"}`);
  return lines.join("\n");
}

export function Completion({
  session,
  onReset,
}: {
  session: SessionState;
  onReset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const summary = buildSummary(session);
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      try {
        window.prompt("Copy your feedback summary:", summary);
      } catch {
        // prompt() unavailable in this environment; nothing more we can do.
      }
    }
  }

  return (
    <section className="card completion">
      <h1>Session Complete</h1>
      <p>Thanks for working through CodeAudit Lab.</p>

      <div className="completion__privacy">
        <h2>Your privacy</h2>
        <ul>
          <li>No accounts or participant names were collected.</li>
          <li>No analytics and no remote data collection — everything ran locally.</li>
          <li>Your responses exist only in this browser's storage, nowhere else.</li>
          <li>Nothing has been automatically submitted to the project creator.</li>
        </ul>
      </div>

      <div className="completion__actions">
        <button className="btn btn--secondary" onClick={handleCopy}>
          {copied ? "Copied!" : "Copy feedback summary"}
        </button>
        <button className="btn btn--ghost" onClick={onReset}>
          Reset session
        </button>
      </div>
    </section>
  );
}
