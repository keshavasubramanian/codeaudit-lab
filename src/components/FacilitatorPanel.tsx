import { useState } from "react";
import { ANSWER_KEY } from "../data/challenge";
import { FEEDBACK_COLLECTION_NOTE, FIX_LAB_NOTE, GROUND_RULES, SCHEDULE, SOCRATIC_QUESTIONS } from "../data/facilitator";

export function FacilitatorPanel({ answerKeyUnlocked }: { answerKeyUnlocked: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="facilitator">
      <button
        type="button"
        className="btn btn--ghost facilitator__toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {open ? "Hide facilitator notes" : "Facilitator notes"}
      </button>

      {open && (
        <div className="facilitator__panel">
          <h2>Suggested 30-minute schedule</h2>
          <ul>
            {SCHEDULE.map((item) => (
              <li key={item.time}>
                <strong>{item.time}</strong> — {item.activity}
              </li>
            ))}
          </ul>

          <h2>Ground rules</h2>
          <ul>
            {GROUND_RULES.map((rule, i) => (
              <li key={i}>{rule}</li>
            ))}
          </ul>

          <h2>Optional Socratic questions</h2>
          <ul>
            {SOCRATIC_QUESTIONS.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>

          <h2>Answer key</h2>
          {answerKeyUnlocked ? (
            ANSWER_KEY.map((issue) => (
              <details key={issue.id}>
                <summary>{issue.title}</summary>
                <p>{issue.explanation}</p>
                <p>{issue.fix}</p>
                <pre className="facilitator-code">{issue.fixCode}</pre>
              </details>
            ))
          ) : (
            <p className="facilitator__locked">
              Hidden until the current participant reaches Guided Review, so a glance at this
              panel can't spoil the audit. Titles and fixes will appear here automatically once
              they get there.
            </p>
          )}

          <h2>Collecting feedback</h2>
          <p>{FEEDBACK_COLLECTION_NOTE}</p>

          <h2>The optional "Run tests" panel</h2>
          <p>{FIX_LAB_NOTE}</p>
        </div>
      )}
    </div>
  );
}
