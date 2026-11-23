import { useState } from "react";
import { CODE_LINES, HINTS, REQUIREMENTS } from "../data/challenge";
import type { IssueEntry } from "../types";

interface CodeAuditProps {
  suspiciousLines: number[];
  issueEntries: [IssueEntry, IssueEntry, IssueEntry];
  revealedHints: boolean[];
  onToggleLine: (lineNumber: number) => void;
  onIssueChange: (index: 0 | 1 | 2, field: keyof IssueEntry, value: string) => void;
  onRevealHint: (index: number) => void;
  onSubmit: () => void;
}

export function CodeAudit({
  suspiciousLines,
  issueEntries,
  revealedHints,
  onToggleLine,
  onIssueChange,
  onRevealHint,
  onSubmit,
}: CodeAuditProps) {
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const hasAnyIssueText = issueEntries.some(
    (entry) => entry.problem.trim() || entry.explanation.trim() || entry.fix.trim()
  );

  function handleSubmit() {
    setAttemptedSubmit(true);
    if (hasAnyIssueText) {
      onSubmit();
    }
  }

  return (
    <section className="card audit">
      <h1>Code Audit</h1>

      <div className="audit__requirements">
        <h2>Requirements</h2>
        <ol>
          {REQUIREMENTS.map((req, i) => (
            <li key={i}>{req}</li>
          ))}
        </ol>
        <p className="hint-text">
          Input assumptions: <code>capacity</code> is an integer. <code>requests</code> is a list
          of <code>(student_id, timestamp)</code> tuples, with string IDs and nonnegative integer
          timestamps.
        </p>
      </div>

      <div className="audit__code-panel">
        <h2>allocate_event_spots.py</h2>
        <p className="hint-text">Click a line number to flag it as suspicious.</p>
        <pre className="code-block" aria-label="Python code under review">
          {CODE_LINES.map((line, i) => {
            const lineNumber = i + 1;
            const flagged = suspiciousLines.includes(lineNumber);
            return (
              <div key={lineNumber} className={`code-line ${flagged ? "code-line--flagged" : ""}`}>
                <button
                  type="button"
                  className="code-line__number"
                  onClick={() => onToggleLine(lineNumber)}
                  aria-pressed={flagged}
                  aria-label={`Flag line ${lineNumber} as suspicious`}
                >
                  {lineNumber}
                </button>
                <code className="code-line__text">{line || " "}</code>
              </div>
            );
          })}
        </pre>
      </div>

      <div className="audit__issues">
        <h2>Your findings</h2>
        <p className="hint-text">
          Log up to three suspected issues. For each, describe the problem, explain why it's a
          problem, and propose a fix.
        </p>
        {([0, 1, 2] as const).map((index) => (
          <fieldset className="issue-card" key={index}>
            <legend>Issue {index + 1}</legend>
            <label>
              Suspected problem
              <textarea
                rows={2}
                value={issueEntries[index].problem}
                onChange={(e) => onIssueChange(index, "problem", e.target.value)}
                placeholder="e.g. Something looks off around the slicing logic..."
              />
            </label>
            <label>
              Explanation
              <textarea
                rows={2}
                value={issueEntries[index].explanation}
                onChange={(e) => onIssueChange(index, "explanation", e.target.value)}
                placeholder="Why does this matter? What input would trigger it?"
              />
            </label>
            <label>
              Proposed fix
              <textarea
                rows={2}
                value={issueEntries[index].fix}
                onChange={(e) => onIssueChange(index, "fix", e.target.value)}
                placeholder="How would you change the code?"
              />
            </label>
          </fieldset>
        ))}
        {attemptedSubmit && !hasAnyIssueText && (
          <p className="form-warning">Jot down at least one observation before continuing — even a guess is useful.</p>
        )}
      </div>

      <div className="audit__hints">
        <h2>Hints</h2>
        <ul className="hint-list">
          {HINTS.map((hint, i) => (
            <li key={i}>
              {revealedHints[i] ? (
                <p className="hint-revealed">{hint.question}</p>
              ) : (
                <button type="button" className="btn btn--ghost" onClick={() => onRevealHint(i)}>
                  Reveal hint {i + 1}
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      <button className="btn btn--primary" onClick={handleSubmit}>
        Submit Findings & Continue
      </button>
    </section>
  );
}
