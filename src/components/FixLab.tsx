import { useEffect, useState, type ComponentType, type KeyboardEvent } from "react";
import type { Challenge } from "../data/challenge";
import { runChecks, type HarnessResult, type RunStatus } from "../lab/runner";
import { comparePrediction, labelFor, recapSentence } from "../lib/prediction";
import type { Prediction } from "../types";

const ISSUE_LABEL = { issue1: "Issue 1", issue2: "Issue 2", issue3: "Issue 3" } as const;

interface FixLabProps {
  challenge: Challenge;
  code: string | null;
  onCodeChange: (code: string | null) => void;
  onResult: (result: { passed: number; total: number } | null) => void;
  prediction: Prediction | null;
  onPrediction: (prediction: Prediction | null) => void;
}

type EditorComponent = ComponentType<{ value: string; onChange: (value: string) => void; label: string }>;

type Phase = { kind: "idle" } | { kind: RunStatus } | { kind: "done"; result: HarnessResult } | { kind: "error"; message: string };

export function FixLab({ challenge, code, onCodeChange, onResult, prediction, onPrediction }: FixLabProps) {
  const draft = challenge.codeLines.join("\n");
  const source = code ?? draft;
  const editorLabel = `Python code for ${challenge.functionName}`;
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [ranSource, setRanSource] = useState<string | null>(null);
  // CodeMirror is loaded on demand; the plain textarea shows while it loads or if loading fails.
  const [Editor, setEditor] = useState<EditorComponent | null>(null);
  const busy = phase.kind === "loading" || phase.kind === "running";
  // Predict first: until the student guesses or skips (and hasn't started editing), the editor is hidden.
  const needsPrediction = prediction === null && code === null;
  const [guess, setGuess] = useState<string[]>([]);
  const comparison = comparePrediction(prediction);

  useEffect(() => {
    let cancelled = false;
    import("./CodeMirrorEditor")
      .then((m) => { if (!cancelled) setEditor(() => m.default); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function runTests(pred: Prediction | null) {
    setPhase({ kind: "running" });
    setRanSource(source);
    try {
      const result = await runChecks(challenge.id, source, (s) => setPhase({ kind: s }));
      setPhase({ kind: "done", result });
      onResult(result.ok ? { passed: result.checks.filter((c) => c.passed).length, total: result.checks.length } : null);
      // The prediction is compared with the first run of the untouched AI draft only.
      if (pred && !pred.skipped && pred.actualFail === null && result.ok && source === draft) {
        onPrediction({ ...pred, actualFail: result.checks.filter((c) => !c.passed).map((c) => c.id) });
      }
    } catch (err) {
      setPhase({ kind: "error", message: err instanceof Error ? err.message : String(err) });
    }
  }

  function handleLockIn() {
    const made: Prediction = { skipped: false, expectedFail: guess, actualFail: null };
    onPrediction(made);
    void runTests(made);
  }

  function handleSkip() {
    onPrediction({ skipped: true, expectedFail: [], actualFail: null });
  }

  function toggleGuess(id: string) {
    setGuess((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  }

  function handleReset() {
    onCodeChange(null);
    onResult(null);
    setPhase({ kind: "idle" });
  }

  // Enter keeps the current indent (plus 4 spaces after a colon). Tab is left alone so keyboard users can leave the editor.
  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const line = value.slice(lineStart, start);
    const indent = (line.match(/^ */)?.[0] ?? "") + (line.trimEnd().endsWith(":") ? "    " : "");
    e.preventDefault();
    const next = value.slice(0, start) + "\n" + indent + value.slice(end);
    onCodeChange(next);
    const caret = start + 1 + indent.length;
    requestAnimationFrame(() => el.setSelectionRange(caret, caret));
  }

  const result = phase.kind === "done" ? phase.result : null;
  const passed = result?.checks.filter((c) => c.passed).length ?? 0;

  return (
    <section className="sheet fixlab" aria-labelledby="fixlab-title">
      <div className="printout-head">
        <span className="kicker kicker--plain">✱ Prove it · optional</span>
        <span className="kicker kicker--plain">runs in your browser</span>
      </div>

      <div className="fixlab-body">
        <h2 id="fixlab-title">Fix it, then run the tests.</h2>
        <p className="muted">
          Edit the AI draft below and run {challenge.checkCount} checks against it. The Python runs inside your browser; your code isn't
          sent anywhere. The first run downloads Python (about 10&nbsp;MB) from this same site, so it takes a few seconds.
        </p>

        {needsPrediction ? (
          <>
            <fieldset className="fixlab-predict">
              <legend>Before you run anything: which checks do you think the AI draft will fail?</legend>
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
              <button className="btn btn--ink" onClick={handleLockIn} disabled={busy}>
                Lock in my guess and run the AI draft
              </button>
              <button className="btn btn--text" onClick={handleSkip} disabled={busy}>
                Skip prediction
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="fixlab-editor-wrap" data-testid="fixlab-editor">
              {Editor ? (
                <Editor value={source} onChange={onCodeChange} label={editorLabel} />
              ) : (
                <textarea
                  id="fixlab-editor"
                  className="fixlab-editor"
                  aria-label={editorLabel}
                  value={source}
                  onChange={(e) => onCodeChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  wrap="off"
                />
              )}
            </div>
            {Editor && (
              <p className="muted fixlab-hint">Tab moves focus out of the editor. Use Ctrl/Cmd+] to indent and Ctrl/Cmd+[ to outdent.</p>
            )}

            <div className="actions fixlab-actions">
              <button className="btn btn--ink" onClick={() => void runTests(prediction)} disabled={busy}>
                {phase.kind === "loading" ? "Loading Python…" : phase.kind === "running" ? "Running…" : "Run tests"}
              </button>
              <button className="btn btn--text" onClick={handleReset} disabled={busy || code === null}>
                Reset to the AI draft
              </button>
            </div>

          </>
        )}

        <div className="fixlab-results" aria-live="polite">
          {comparison && (
            <section className="fixlab-recap" aria-label="Your prediction compared with the first run">
              <p className="kicker kicker--plain">✱ Your prediction vs. the first run on the AI draft</p>
              <p className="fixlab-recap-line">{recapSentence(comparison)}</p>
              <ul className="fixlab-recap-list">
                {comparison.hits.map((id) => (
                  <li key={id} className="is-hit"><span className="fixlab-recap-mark" aria-hidden="true">✓</span><span className="fixlab-recap-text">{labelFor(challenge, id)} <em>You expected this to fail.</em></span></li>
                ))}
                {comparison.surprises.map((id) => (
                  <li key={id} className="is-surprise"><span className="fixlab-recap-mark" aria-hidden="true">!</span><span className="fixlab-recap-text">{labelFor(challenge, id)} <em>Surprise: you didn't expect this to fail.</em></span></li>
                ))}
                {comparison.falseAlarms.map((id) => (
                  <li key={id} className="is-alarm"><span className="fixlab-recap-mark" aria-hidden="true">?</span><span className="fixlab-recap-text">{labelFor(challenge, id)} <em>You expected a failure here, but it passed.</em></span></li>
                ))}
              </ul>
            </section>
          )}
          {phase.kind === "error" && <p className="fixlab-error">{phase.message}</p>}
          {result && !result.ok && <p className="fixlab-error">{result.error}</p>}
          {result && ranSource !== source && (
            <p className="muted fixlab-stale">You've edited the code since this run. Run the tests again to check it.</p>
          )}
          {result?.ok && (
            <>
              <p className={`fixlab-score${passed === result.checks.length ? " is-all" : ""}`}>
                {passed} of {result.checks.length} checks pass
                {passed === result.checks.length && " — all three issues fixed."}
              </p>
              <ul className="fixlab-checks">
                {result.checks.map((c) => (
                  <li key={c.id} className={c.passed ? "is-pass" : "is-fail"}>
                    <span className="fixlab-mark" aria-hidden="true">{c.passed ? "✓" : "✗"}</span>
                    <span className="sr-only">{c.passed ? "Passed:" : "Failed:"}</span>
                    <span className="fixlab-label">
                      {c.label}
                      {c.issue && <span className="fixlab-issue">{ISSUE_LABEL[c.issue]}</span>}
                      {!c.passed && c.detail && <code className="fixlab-detail">{c.detail}</code>}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
