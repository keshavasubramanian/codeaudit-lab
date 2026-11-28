import { useState } from "react";
import { getChallenge, type Challenge } from "../data/challenge";
import { formatLines, matchFlaggedLines } from "../lib/flagMatch";
import { predictionSummary } from "../lib/prediction";
import type { SessionState } from "../types";

function flaggedLinesSummary(flagged: number[], challenge: Challenge): string[] {
  if (flagged.length === 0) return ["Flagged lines: none"];
  const { perIssue, unmatched } = matchFlaggedLines(flagged, challenge.answerKey);
  const out = [`Flagged lines: ${[...flagged].sort((a, b) => a - b).join(", ")}`];
  perIssue.forEach((hits, i) => {
    out.push(`  Issue ${i + 1}: ${hits.length > 0 ? `flagged ${formatLines(hits)}` : "no flagged line here"}`);
  });
  if (unmatched.length > 0) out.push(`  Other flagged lines (not one of the three planted issues): ${unmatched.join(", ")}`);
  return out;
}

function buildSummary(session: SessionState): string {
  const challenge = getChallenge(session.challengeId);
  const lines: string[] = [];
  lines.push("CodeAudit Lab — Feedback Summary");
  lines.push("(generated locally in your browser; not submitted anywhere)");
  lines.push("");
  lines.push(`Challenge: ${challenge.title} (${challenge.functionName})`);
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
  lines.push(...flaggedLinesSummary(session.suspiciousLines, challenge));
  lines.push("");
  lines.push(
    session.fixResult
      ? `Fix-and-test (optional): ${session.fixResult.passed} of ${session.fixResult.total} checks passed on your last run`
      : "Fix-and-test (optional): not run",
  );
  lines.push(...predictionSummary(session.prediction, challenge));
  lines.push("");
  const before = session.confidenceBefore ?? "(no answer)";
  const after = session.confidenceAfter ?? "(no answer)";
  lines.push(`Confidence at spotting bugs in AI-written code (1-5): ${before} → ${after}`);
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
    <section className="completion">
      <header className="page-head">
        <p className="kicker">✱ Done</p>
        <h1>
          Session <span className="pen-underline">complete</span>.
        </h1>
        <p className="lead">Thanks for working through CodeAudit Lab.</p>
      </header>

      <div className="completion-grid">
        <div className="sheet summary-sheet">
          <p className="kicker">✱ Your feedback summary</p>
          <p className="muted">
            Select the text, or use the copy button — either way you can see exactly what would be
            shared. Sharing it is entirely up to you.
          </p>
          <textarea
            className="summary-preview"
            readOnly
            rows={12}
            value={summary}
            onFocus={(e) => e.target.select()}
            aria-label="Feedback summary text"
          />
          <div className="actions">
            <button className="btn btn--ink" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy feedback summary"}
            </button>
            <button className="btn btn--text" onClick={onReset}>
              Reset session
            </button>
          </div>
        </div>

        <aside className="sheet privacy">
          <p className="kicker">✱ Your privacy</p>
          <ul>
            <li>No accounts or participant names were asked for.</li>
            <li>No analytics code runs on this page.</li>
            <li>Your responses are saved in this browser's local storage, not on a server.</li>
            <li>Nothing here is automatically sent to the project creator or anyone else.</li>
            <li>
              If you used "Run tests", your browser downloaded Python (Pyodide) from this same site, not a third party. Your
              code ran on your device and was not uploaded.
            </li>
          </ul>
        </aside>
      </div>
    </section>
  );
}
