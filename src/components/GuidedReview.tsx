import { useMemo, type CSSProperties } from "react";
import type { Challenge } from "../data/challenge";
import { diffLines } from "../lib/diff";
import type { IssueEntry, Prediction, SessionState } from "../types";
import { formatLines, matchFlaggedLines } from "../lib/flagMatch";
import { FixLab } from "./FixLab";
import { PredictCard } from "./PredictCard";
import { PenCircle } from "./PenCircle";
import * as sfx from "../lib/sfx";
import { reducedMotion } from "../lib/motion";

interface GuidedReviewProps {
  challenge: Challenge;
  suspiciousLines: number[];
  issueEntries: [IssueEntry, IssueEntry, IssueEntry];
  fixCode: string | null;
  onFixCodeChange: (code: string | null) => void;
  onFixResult: (result: SessionState["fixResult"]) => void;
  prediction: Prediction | null;
  onPrediction: (prediction: Prediction | null) => void;
  onBack: () => void;
  onContinue: () => void;
}

const SIGN = { del: "−", add: "+", same: " " } as const;

function MiniDiff({ removed, added }: { removed: string; added: string }) {
  const lines = diffLines(removed.split("\n"), added.split("\n"));
  return (
    <div className="diff diff--mini">
      {lines.map((line, i) => (
        <div key={i} className={`diff-line is-${line.kind}`}>
          <span className="diff-sign">{SIGN[line.kind]}</span>
          <code>{line.text || " "}</code>
        </div>
      ))}
    </div>
  );
}

export function GuidedReview({ challenge, suspiciousLines, issueEntries, fixCode, onFixCodeChange, onFixResult, prediction, onPrediction, onBack, onContinue }: GuidedReviewProps) {
  const loggedFindings = issueEntries
    .map((entry, i) => ({ entry, n: i + 1 }))
    .filter(({ entry }) => entry.problem.trim() || entry.explanation.trim() || entry.fix.trim());
  const { perIssue, unmatched } = matchFlaggedLines(suspiciousLines, challenge.answerKey);
  const fullDiff = useMemo(
    () => diffLines(challenge.codeLines, challenge.correctedCode.split("\n")),
    [challenge],
  );

  // The walkthrough stays hidden until the student predicts or skips, so the guess is their own.
  // A session that had already started editing (saved before this step existed) counts as revealed.
  const revealed = prediction !== null || fixCode !== null;

  // The reveal is a "papers handed back" moment: one pen stroke per answer card as it lands.
  function handlePrediction(next: Prediction) {
    if (!reducedMotion) {
      sfx.playNow((c, out, t) => {
        for (let k = 0; k < 3; k++) sfx.scratch(c, out, t + 0.35 + k * 0.2, 0.3);
      });
    }
    onPrediction(next);
  }

  return (
    <section className="review">
      <header className="page-head">
        <p className="kicker">✱ Step 3 of 4 · about 8 minutes</p>
        <h1>What the red pen found.</h1>
        {revealed ? (
          <p className="lead">
            The draft has three intentional issues. Compare them with your notes — this is feedback
            for building a review habit, not a measurement of your ability. Further down, you can
            try your own fix and run real tests against it.
          </p>
        ) : (
          <p className="lead">
            The draft has three intentional issues. Before you see them, make one guess about how the
            AI draft will do against the tests.
          </p>
        )}
      </header>

      {!revealed && <PredictCard challenge={challenge} onPrediction={handlePrediction} />}

      {revealed && prediction && !prediction.skipped && (
        <p className="sheet predict-locked">
          Your guess is locked in. Read the walkthrough, then{" "}
          <a href="#fixlab-title">see how the draft did against the tests</a> and how that compares with your guess.
        </p>
      )}

      {revealed && (<>
      <div className="review-grid">
        <aside className="sheet your-notes">
          <p className="kicker">✱ Your notes</p>
          {loggedFindings.length === 0 ? (
            <p className="muted">You didn't log any notes.</p>
          ) : (
            loggedFindings.map(({ entry, n }) => (
              <div className="your-note" key={n}>
                <p className="your-note-num">Issue {n}</p>
                {entry.problem && <p><strong>Problem.</strong> {entry.problem}</p>}
                {entry.explanation && <p><strong>Why.</strong> {entry.explanation}</p>}
                {entry.fix && <p><strong>Fix.</strong> {entry.fix}</p>}
              </div>
            ))
          )}
        </aside>

        <div className="answers">
          {unmatched.length > 0 && (
            <p className="flag-feedback flag-feedback--also">
              Also flagged: {unmatched.join(", ")} — worth a second look, but not one of the three planted issues.
            </p>
          )}
          {challenge.answerKey.map((issue, i) => (
            <article className="sheet answer" key={issue.id} style={{ "--i": i } as CSSProperties}>
              <p className="answer-num">
                <span className="answer-num-ring">
                  {String(i + 1).padStart(2, "0")}
                  <PenCircle delay={450 + i * 200} />
                </span>
              </p>
              <h2>{issue.title.replace(/^Issue \d+ — /, "")}</h2>
              <p>{issue.explanation}</p>
              <p className={`flag-feedback margin-note${perIssue[i].length > 0 ? " is-hit" : ""}`}>
                {perIssue[i].length > 0 ? (
                  <>
                    You flagged {formatLines(perIssue[i])} <span className="check-stamp" aria-hidden="true">✓</span>
                  </>
                ) : (
                  `Where to look: ${formatLines(issue.lines)}. None of your flagged lines landed here this time.`
                )}
              </p>
              <MiniDiff removed={issue.affectedCode} added={issue.fixCode} />
              <p className="answer-fix">
                <span className="kicker kicker--plain">Fix</span> {issue.fix}
              </p>
            </article>
          ))}
        </div>
      </div>

      <FixLab challenge={challenge} code={fixCode} onCodeChange={onFixCodeChange} onResult={onFixResult} prediction={prediction} onPrediction={onPrediction} />

      <section className="sheet full-diff">
        <div className="printout-head">
          <span className="kicker kicker--plain">✱ Before → after</span>
          <span className="kicker kicker--plain">{challenge.functionName}.py</span>
        </div>
        <div className="diff" role="table" aria-label="Line diff of the original and corrected function">
          {fullDiff.map((line, i) => (
            <div key={i} role="row" className={`diff-line is-${line.kind}`}>
              <span role="cell" className="diff-no">{line.kind === "add" ? "" : line.oldNo}</span>
              <span role="cell" className="diff-no">{line.kind === "del" ? "" : line.newNo}</span>
              <span role="cell" className="diff-sign">{SIGN[line.kind]}</span>
              <code role="cell">{line.text || " "}</code>
            </div>
          ))}
        </div>
        <p className="printout-foot">
          <span className="legend legend--del">−</span> removed from the AI draft
          <span className="legend legend--add">+</span> added in the corrected version
        </p>
      </section>
      </>)}

      <div className="actions">
        <button className="btn btn--text" onClick={onBack}>
          ← Back to your findings
        </button>
        {revealed && (
          <button className="btn btn--ink" onClick={onContinue}>
            Continue to Reflection
          </button>
        )}
      </div>
    </section>
  );
}
