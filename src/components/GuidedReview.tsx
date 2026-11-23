import { ANSWER_KEY, CODE_LINES, CORRECTED_CODE } from "../data/challenge";

export function GuidedReview({ onContinue }: { onContinue: () => void }) {
  return (
    <section className="card review">
      <h1>Guided Review</h1>
      <p className="hint-text">
        Here are the three intentional issues in the original code. This is educational feedback
        meant to help you build a mental checklist for auditing AI-generated code — it is not a
        scientific measurement of your ability.
      </p>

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

      <button className="btn btn--primary" onClick={onContinue}>
        Continue to Reflection
      </button>
    </section>
  );
}
