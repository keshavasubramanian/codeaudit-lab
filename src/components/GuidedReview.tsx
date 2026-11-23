import { ANSWER_KEY, CODE_LINES, CORRECTED_CODE } from "../data/challenge";
import type { IssueEntry } from "../types";

interface GuidedReviewProps {
  issueEntries: [IssueEntry, IssueEntry, IssueEntry];
  onBack: () => void;
  onContinue: () => void;
}

export function GuidedReview({ issueEntries, onBack, onContinue }: GuidedReviewProps) {
  const loggedFindings = issueEntries.filter(
    (entry) => entry.problem.trim() || entry.explanation.trim() || entry.fix.trim()
  );

  return (
    <section className="card review">
      <h1>Guided Review</h1>
      <p className="hint-text">
        Here are the three intentional issues in the original code. This is educational feedback
        meant to help you build a mental checklist for auditing AI-generated code — it is not a
        scientific measurement of your ability.
      </p>

      {loggedFindings.length > 0 && (
        <div className="review__your-findings">
          <h2>Your findings</h2>
          <p className="hint-text">What you logged during the audit, for comparison below.</p>
          {loggedFindings.map((entry, i) => (
            <div className="your-finding" key={i}>
              <p>
                <strong>Problem:</strong> {entry.problem || "—"}
              </p>
              <p>
                <strong>Explanation:</strong> {entry.explanation || "—"}
              </p>
              <p>
                <strong>Fix:</strong> {entry.fix || "—"}
              </p>
            </div>
          ))}
        </div>
      )}

      {ANSWER_KEY.map((issue) => (
        <article className="answer-card" key={issue.id}>
          <h2>{issue.title}</h2>
          <p className="answer-card__label">Affected code</p>
          <pre className="code-block code-block--small">{issue.affectedCode}</pre>
          <p className="answer-card__label">Why it's a problem</p>
          <p>{issue.explanation}</p>
          <p className="answer-card__label">Fix</p>
          <pre className="code-block code-block--small">{issue.fix}</pre>
        </article>
      ))}

      <div className="review__comparison">
        <h2>Before / After</h2>
        <div className="comparison-grid">
          <div>
            <h3>Before (original)</h3>
            <pre className="code-block code-block--small">{CODE_LINES.join("\n")}</pre>
          </div>
          <div>
            <h3>After (corrected)</h3>
            <pre className="code-block code-block--small">{CORRECTED_CODE}</pre>
          </div>
        </div>
      </div>

      <div className="review__actions">
        <button className="btn btn--ghost" onClick={onBack}>
          ← Back to your findings
        </button>
        <button className="btn btn--primary" onClick={onContinue}>
          Continue to Reflection
        </button>
      </div>
    </section>
  );
}
