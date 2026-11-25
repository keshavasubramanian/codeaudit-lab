import { ConfidenceScale } from "./ConfidenceScale";
import type { ReflectionAnswers } from "../types";

interface ReflectionProps {
  reflection: ReflectionAnswers;
  confidenceAfter: number | null;
  onConfidenceChange: (value: number) => void;
  onChange: (field: keyof ReflectionAnswers, value: string | number) => void;
  onBack: () => void;
  onSubmit: () => void;
}

type TextField = "surprise" | "nextQuestion" | "confusing" | "wouldUseAgain";

const TEXT_QUESTIONS: { n: number; field: TextField; prompt: string }[] = [
  { n: 1, field: "surprise", prompt: "Which issue surprised you most, and why?" },
  { n: 2, field: "nextQuestion", prompt: "What question will you ask yourself next time you review AI-generated code?" },
  { n: 3, field: "confusing", prompt: "Was anything confusing about the lab?" },
];

export function Reflection({ reflection, confidenceAfter, onConfidenceChange, onChange, onBack, onSubmit }: ReflectionProps) {
  return (
    <section className="reflection">
      <header className="page-head">
        <p className="kicker">✱ Step 4 of 4 · about 5 minutes</p>
        <h1>Before you put the pen down.</h1>
        <p className="lead">
          Answer as much or as little as you like. Your answers stay in this browser — no accounts,
          no names, and nothing is sent anywhere automatically.
        </p>
      </header>

      <div className="sheet reflection-sheet">
        {TEXT_QUESTIONS.map((q) => (
          <label className="question" key={q.field}>
            <span className="question-prompt">
              <span className="question-num">{q.n}</span> {q.prompt}
            </span>
            <textarea rows={3} value={reflection[q.field]} onChange={(e) => onChange(q.field, e.target.value)} />
          </label>
        ))}

        <fieldset className="question">
          <legend className="question-prompt">
            <span className="question-num">4</span> On a 1–5 scale, how useful was this activity?
          </legend>
          <div className="scale">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="scale-option">
                <input
                  type="radio"
                  name="usefulness"
                  value={n}
                  checked={reflection.usefulness === n}
                  onChange={() => onChange("usefulness", n)}
                />
                <span>{n}</span>
              </label>
            ))}
          </div>
          <div className="scale-ends" aria-hidden="true">
            <span>Not useful</span>
            <span>Very useful</span>
          </div>
        </fieldset>

        <fieldset className="question">
          <legend className="question-prompt">
            <span className="question-num">5</span> How confident are you at spotting bugs in AI-written code? <span className="muted">(optional)</span>
          </legend>
          <ConfidenceScale name="confidence-after" value={confidenceAfter} onChange={onConfidenceChange} />
        </fieldset>

        <label className="question">
          <span className="question-prompt">
            <span className="question-num">6</span> Would you voluntarily use another exercise like
            this? Why or why not?
          </span>
          <textarea rows={3} value={reflection.wouldUseAgain} onChange={(e) => onChange("wouldUseAgain", e.target.value)} />
        </label>
      </div>

      <div className="actions">
        <button className="btn btn--text" onClick={onBack}>
          ← Back to Guided Review
        </button>
        <button className="btn btn--ink" onClick={onSubmit}>
          Finish Session
        </button>
      </div>
    </section>
  );
}
