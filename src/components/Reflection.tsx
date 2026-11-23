import type { ReflectionAnswers } from "../types";

interface ReflectionProps {
  reflection: ReflectionAnswers;
  onChange: (field: keyof ReflectionAnswers, value: string | number) => void;
  onBack: () => void;
  onSubmit: () => void;
}

export function Reflection({ reflection, onChange, onBack, onSubmit }: ReflectionProps) {
  return (
    <section className="card reflection">
      <h1>Reflection</h1>
      <p className="hint-text">
        Your answers stay in this browser only — there are no accounts, no names collected, and
        nothing is sent anywhere automatically.
      </p>

      <label className="reflection__question">
        1. Which issue surprised you most, and why?
        <textarea
          rows={3}
          value={reflection.surprise}
          onChange={(e) => onChange("surprise", e.target.value)}
        />
      </label>

      <label className="reflection__question">
        2. What question will you ask yourself next time you review AI-generated code?
        <textarea
          rows={3}
          value={reflection.nextQuestion}
          onChange={(e) => onChange("nextQuestion", e.target.value)}
        />
      </label>

      <label className="reflection__question">
        3. Was anything confusing about the lab?
        <textarea
          rows={3}
          value={reflection.confusing}
          onChange={(e) => onChange("confusing", e.target.value)}
        />
      </label>

      <fieldset className="reflection__question">
        <legend>4. On a 1–5 scale, how useful was this activity?</legend>
        <div className="scale-picker">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="scale-picker__option">
              <input
                type="radio"
                name="usefulness"
                value={n}
                checked={reflection.usefulness === n}
                onChange={() => onChange("usefulness", n)}
              />
              {n}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="reflection__question">
        5. Would you voluntarily use another exercise like this? Why or why not?
        <textarea
          rows={3}
          value={reflection.wouldUseAgain}
          onChange={(e) => onChange("wouldUseAgain", e.target.value)}
        />
      </label>

      <div className="review__actions">
        <button className="btn btn--ghost" onClick={onBack}>
          ← Back to Guided Review
        </button>
        <button className="btn btn--primary" onClick={onSubmit}>
          Finish Session
        </button>
      </div>
    </section>
  );
}
