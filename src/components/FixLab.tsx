import { useEffect, useState, type ComponentType, type KeyboardEvent } from "react";
import type { Challenge } from "../data/challenge";
import { runChecks, type HarnessResult, type RunStatus } from "../lab/runner";

const ISSUE_LABEL = { issue1: "Issue 1", issue2: "Issue 2", issue3: "Issue 3" } as const;

interface FixLabProps {
  challenge: Challenge;
  code: string | null;
  onCodeChange: (code: string | null) => void;
  onResult: (result: { passed: number; total: number } | null) => void;
}

type EditorComponent = ComponentType<{ value: string; onChange: (value: string) => void; label: string }>;

type Phase = { kind: "idle" } | { kind: RunStatus } | { kind: "done"; result: HarnessResult } | { kind: "error"; message: string };

export function FixLab({ challenge, code, onCodeChange, onResult }: FixLabProps) {
  const draft = challenge.codeLines.join("\n");
  const source = code ?? draft;
  const editorLabel = `Python code for ${challenge.functionName}`;
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [ranSource, setRanSource] = useState<string | null>(null);
  // CodeMirror is loaded on demand; the plain textarea shows while it loads or if loading fails.
  const [Editor, setEditor] = useState<EditorComponent | null>(null);
  const busy = phase.kind === "loading" || phase.kind === "running";

  useEffect(() => {
    let cancelled = false;
    import("./CodeMirrorEditor")
      .then((m) => { if (!cancelled) setEditor(() => m.default); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function handleRun() {
    setPhase({ kind: "running" });
    setRanSource(source);
    try {
      const result = await runChecks(challenge.id, source, (s) => setPhase({ kind: s }));
      setPhase({ kind: "done", result });
      onResult(result.ok ? { passed: result.checks.filter((c) => c.passed).length, total: result.checks.length } : null);
    } catch (err) {
      setPhase({ kind: "error", message: err instanceof Error ? err.message : String(err) });
    }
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
          <button className="btn btn--ink" onClick={handleRun} disabled={busy}>
            {phase.kind === "loading" ? "Loading Python…" : phase.kind === "running" ? "Running…" : "Run tests"}
          </button>
          <button className="btn btn--text" onClick={handleReset} disabled={busy || code === null}>
            Reset to the AI draft
          </button>
        </div>

        <div className="fixlab-results" aria-live="polite">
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
