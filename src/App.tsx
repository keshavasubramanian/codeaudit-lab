import { useEffect, useState } from "react";
import { CodeAudit } from "./components/CodeAudit";
import { Completion } from "./components/Completion";
import { FacilitatorPanel } from "./components/FacilitatorPanel";
import { GuidedReview } from "./components/GuidedReview";
import { Intro } from "./components/Intro";
import { Reflection } from "./components/Reflection";
import { StepProgress } from "./components/StepProgress";
import { getChallenge } from "./data/challenge";
import { Welcome } from "./components/Welcome";
import { useSessionState } from "./hooks/useSessionState";
import { reducedMotion } from "./lib/motion";
import { hasProgress, type IssueEntry, type ReflectionAnswers } from "./types";
import "./App.css";


function App() {
  const { session, updateSession, resetSession } = useSessionState();
  const challenge = getChallenge(session.challengeId);
  // The intro opens every page load, whatever step a saved session is on; reduced motion skips it.
  const [introPhase, setIntroPhase] = useState<"intro" | null>(reducedMotion ? null : "intro");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [session.step]);

  function handleStart() {
    updateSession({ step: "audit", startedAt: new Date().toISOString() });
  }

  function handleGoHome() {
    if (session.step === "welcome") return;
    updateSession({ step: "welcome", lastStep: session.step });
  }

  // Resuming leaves startedAt untouched so the session timer keeps counting from the first start.
  function handleContinue() {
    updateSession({ step: session.lastStep ?? (session.completedAt ? "completion" : "audit"), lastStep: null });
  }

  function handleStartOver() {
    if (window.confirm("Start over? This clears your flagged lines, notes and answers from this browser.")) {
      resetSession();
    }
  }

  function handleToggleLine(lineNumber: number) {
    const exists = session.suspiciousLines.includes(lineNumber);
    updateSession({
      suspiciousLines: exists
        ? session.suspiciousLines.filter((n) => n !== lineNumber)
        : [...session.suspiciousLines, lineNumber],
    });
  }

  function handleIssueChange(index: 0 | 1 | 2, field: keyof IssueEntry, value: string) {
    const nextEntries = [...session.issueEntries] as [IssueEntry, IssueEntry, IssueEntry];
    nextEntries[index] = { ...nextEntries[index], [field]: value };
    updateSession({ issueEntries: nextEntries });
  }

  function handleRevealHint(index: number) {
    const next = [...session.revealedHints];
    next[index] = true;
    updateSession({ revealedHints: next });
  }

  function handleAuditSubmit() {
    updateSession({ step: "review" });
  }

  function handleReviewContinue() {
    updateSession({ step: "reflection" });
  }

  function handleBackToAudit() {
    updateSession({ step: "audit" });
  }

  function handleBackToReview() {
    updateSession({ step: "review" });
  }

  function handleReflectionChange(field: keyof ReflectionAnswers, value: string | number) {
    updateSession({ reflection: { ...session.reflection, [field]: value } });
  }

  function handleReflectionSubmit() {
    updateSession({ step: "completion", completedAt: new Date().toISOString() });
  }

  function handleIntroDone() {
    setIntroPhase(null);
  }

  if (introPhase === "intro") {
    return <Intro onDone={handleIntroDone} />;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          className="app-header__brand"
          onClick={handleGoHome}
          aria-label="CodeAudit Lab home"
          title="Back to the home page (your answers are kept)"
        >
          CodeAudit <span>Lab</span>
        </button>
        <div className="header-actions">
          {session.step === "welcome" && !reducedMotion && (
            <button type="button" className="header-pill" onClick={() => setIntroPhase("intro")} aria-label="Replay intro">
              <span aria-hidden="true">↻</span>
              <span className="header-pill-text">Replay intro</span>
            </button>
          )}
          <FacilitatorPanel answerKey={challenge.answerKey} answerKeyUnlocked={session.step !== "welcome" && session.step !== "audit" && !(session.step === "review" && session.prediction === null && session.fixCode === null)} />
        </div>
      </header>

      <main className={`app-main app-main--${session.step}`}>
        <StepProgress current={session.step} />

        {/* Keyed by step so each step turns in like a new page (CSS only; off under reduced motion). */}
        <div className="page-turn" key={session.step}>

        {session.step === "welcome" && (
          <Welcome
            animate={!reducedMotion}
            challenge={challenge}
            onChallengeChange={(challengeId) => updateSession({ challengeId })}
            onStart={handleStart}
            hasProgress={hasProgress(session)}
            confidenceBefore={session.confidenceBefore}
            onConfidenceChange={(confidenceBefore) => updateSession({ confidenceBefore })}
            onContinue={handleContinue}
            onStartOver={handleStartOver}
          />
        )}

        {session.step === "audit" && (
          <CodeAudit
            challenge={challenge}
            startedAt={session.startedAt}
            suspiciousLines={session.suspiciousLines}
            issueEntries={session.issueEntries}
            revealedHints={session.revealedHints}
            onToggleLine={handleToggleLine}
            onIssueChange={handleIssueChange}
            onRevealHint={handleRevealHint}
            onSubmit={handleAuditSubmit}
          />
        )}

        {session.step === "review" && (
          <GuidedReview
            challenge={challenge}
            suspiciousLines={session.suspiciousLines}
            issueEntries={session.issueEntries}
            fixCode={session.fixCode}
            onFixCodeChange={(fixCode) => updateSession({ fixCode })}
            onFixResult={(fixResult) => updateSession({ fixResult })}
            prediction={session.prediction}
            onPrediction={(prediction) => updateSession({ prediction })}
            onBack={handleBackToAudit}
            onContinue={handleReviewContinue}
          />
        )}

        {session.step === "reflection" && (
          <Reflection
            reflection={session.reflection}
            confidenceAfter={session.confidenceAfter}
            onConfidenceChange={(confidenceAfter) => updateSession({ confidenceAfter })}
            onChange={handleReflectionChange}
            onBack={handleBackToReview}
            onSubmit={handleReflectionSubmit}
          />
        )}

        {session.step === "completion" && <Completion session={session} onReset={resetSession} />}
        </div>
      </main>
    </div>
  );
}

export default App;
