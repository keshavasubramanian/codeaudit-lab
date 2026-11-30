import { useState } from "react";
import type { Challenge } from "../data/challenge";
import type { Prediction } from "../types";

interface PredictCardProps {
  challenge: Challenge;
  onPrediction: (prediction: Prediction) => void;
}

/** Shown before the walkthrough, so the guess is made before any answer is on screen. */
export function PredictCard({ challenge, onPrediction }: PredictCardProps) {
  const [guess, setGuess] = useState<string[]>([]);

  function toggleGuess(id: string) {
    setGuess((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  }

  return (
    <section className="sheet fixlab predict-card" aria-labelledby="predict-title">
      <div className="printout-head">
        <span className="kicker kicker--plain">✱ Before the reveal · optional</span>
        <span className="kicker kicker--plain">{challenge.checkCount} real tests</span>
      </div>
      <div className="fixlab-body">
        <h2 id="predict-title">Predict first, then see the answers.</h2>
        <p className="muted">
          The AI draft will be run against {challenge.checkCount} real tests. Make your guess now, while it's still
          your own judgment: the walkthrough and the test results appear once you lock in or skip.
        </p>
        <fieldset className="fixlab-predict">
          <legend>Which checks do you think the AI draft will fail?</legend>
          <p className="muted">
            Tick the ones you expect to fail, or none if you think it passes everything. There's no score; comparing
            your guess with the result is the point.
          </p>
          {challenge.checks.map((c) => (
            <label key={c.id} className="fixlab-guess">
              <input type="checkbox" checked={guess.includes(c.id)} onChange={() => toggleGuess(c.id)} />
              <span>{c.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="actions fixlab-actions">
          <button className="btn btn--ink" onClick={() => onPrediction({ skipped: false, expectedFail: guess, actualFail: null })}>
            Lock in my guess and reveal
          </button>
          <button className="btn btn--text" onClick={() => onPrediction({ skipped: true, expectedFail: [], actualFail: null })}>
            Skip prediction
          </button>
        </div>
      </div>
    </section>
  );
}
