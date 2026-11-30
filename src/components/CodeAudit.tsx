import { useState } from "react";
import type { Challenge } from "../data/challenge";
import type { IssueEntry } from "../types";
import { AuditTimer } from "./AuditTimer";
import { PenCircle } from "./PenCircle";
import * as sfx from "../lib/sfx";

interface CodeAuditProps {
  challenge: Challenge;
  startedAt: string | null;
  suspiciousLines: number[];
  issueEntries: [IssueEntry, IssueEntry, IssueEntry];
  revealedHints: boolean[];
  onToggleLine: (lineNumber: number) => void;
  onIssueChange: (index: 0 | 1 | 2, field: keyof IssueEntry, value: string) => void;
  onRevealHint: (index: number) => void;
  onSubmit: () => void;
}

const FIELDS: { key: keyof IssueEntry; label: string; placeholder: string }[] = [
  { key: "problem", label: "Suspected problem", placeholder: "What looks wrong, and on which line?" },
  { key: "explanation", label: "Why it matters", placeholder: "What input would break it? What would a student see?" },
  { key: "fix", label: "Proposed fix", placeholder: "How would you change the code?" },
];

/** Renders a string where `backtick` spans are code. */
function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part))}
    </>
  );
}

export function CodeAudit({
  challenge,
  startedAt,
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
    (entry) => entry.problem.trim() || entry.explanation.trim() || entry.fix.trim(),
  );
  const flagged = [...suspiciousLines].sort((a, b) => a - b);

  function handleSubmit() {
    setAttemptedSubmit(true);
    if (hasAnyIssueText) onSubmit();
  }

  return (
    <section className="audit">
      <header className="page-head">
        <p className="kicker">✱ Step 2 of 4 · about 30 minutes</p>
        <h1>Audit the AI's draft.</h1>
        <p className="lead">
          Read the requirements, then mark anything in the code that doesn't hold up. Rough notes
          are fine — you'll compare them with a guided review next.
        </p>
        <AuditTimer startedAt={startedAt} />
      </header>

      <div className="sheet requirements">
        <p className="kicker">✱ Requirements</p>
        <ol className="req-list">
          {challenge.requirements.map((req, i) => (
            <li key={i}>
              <span className="req-num">{String(i + 1).padStart(2, "0")}</span>
              <span>{req}</span>
            </li>
          ))}
        </ol>
        <p className="assumptions">
          Inputs: <InlineCode text={challenge.inputsNote} />
        </p>
      </div>

      <div className="audit-grid">
        <figure className="sheet printout">
          <div className="printout-head">
            <span className="kicker kicker--plain">✱ AI draft · unreviewed</span>
            <span className="kicker kicker--plain">{challenge.functionName}.py</span>
          </div>
          <div className="printout-body" role="group" aria-label="Python code under review. Line number buttons flag a line.">
            {challenge.codeLines.map((line, i) => {
              const n = i + 1;
              const isFlagged = suspiciousLines.includes(n);
              return (
                <div key={n} className={`code-row${isFlagged ? " is-flagged" : ""}`}>
                  <button
                    type="button"
                    className="code-ln"
                    onClick={() => {
                      if (!isFlagged) sfx.playNow((c, out, t) => sfx.scratch(c, out, t, 0.28));
                      onToggleLine(n);
                    }}
                    aria-pressed={isFlagged}
                    aria-label={`${isFlagged ? "Unflag" : "Flag"} line ${n}`}
                  >
                    {n}
                    {isFlagged && <PenCircle />}
                  </button>
                  <code className="code-text">{line || " "}</code>
                </div>
              );
            })}
          </div>
          <figcaption className="printout-foot">
            {flagged.length === 0
              ? "Tap a line number to flag it as suspicious."
              : `Flagged ${flagged.length === 1 ? "line" : "lines"}: ${flagged.join(", ")}`}
            <span className="swipe-hint"> · Swipe the code sideways to see long lines.</span>
          </figcaption>
        </figure>

        <div className="notes">
          <h2 className="notes-title">Your margin notes</h2>
          <p className="muted">
            Log up to three issues. One clear observation is enough to continue.
          </p>

          {([0, 1, 2] as const).map((index) => (
            <fieldset className="sheet note-card" key={index}>
              <legend className="note-legend">
                <span className="note-num">{index + 1}</span> Issue {index + 1}
              </legend>
              {FIELDS.map((field) => (
                <label key={field.key} className="field">
                  <span className="field-label">{field.label}</span>
                  <textarea
                    rows={2}
                    value={issueEntries[index][field.key]}
                    onChange={(e) => onIssueChange(index, field.key, e.target.value)}
                    placeholder={field.placeholder}
                  />
                </label>
              ))}
            </fieldset>
          ))}

          <div className="hints">
            <p className="kicker">✱ Stuck? Optional hints</p>
            <ul>
              {challenge.hints.map((hint, i) => (
                <li key={i}>
                  {revealedHints[i] ? (
                    <p className="hint-text">
                      <span className="hint-num">{i + 1}.</span> {hint.question}
                    </p>
                  ) : (
                    <button type="button" className="btn btn--text" onClick={() => onRevealHint(i)}>
                      Reveal hint {i + 1}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {attemptedSubmit && !hasAnyIssueText && (
            <p className="form-warning" role="alert">
              Jot down at least one observation before continuing — even a guess is useful.
            </p>
          )}

          <div className="actions">
            <button className="btn btn--ink" onClick={handleSubmit}>
              Submit Findings &amp; Continue
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
