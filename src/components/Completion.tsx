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
  const summary = buildSummary(session);

  async function handleCopy() {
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
          <li>No accounts or participant names were asked for.</li>
          <li>No analytics code runs on this page.</li>
          <li>Your responses are saved in this browser's local storage, not on a server.</li>
          <li>Nothing here is automatically sent to the project creator or anyone else.</li>
        </ul>
      </div>

      <div className="completion__summary">
        <h2>Feedback summary</h2>
        <p className="hint-text">
          Select the text below, or use the copy button — either way, you can see exactly what
          would be shared.
        </p>
        <textarea className="summary-preview" readOnly rows={10} value={summary} onFocus={(e) => e.target.select()} />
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
